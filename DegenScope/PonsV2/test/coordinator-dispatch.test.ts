import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  encodeAbiParameters,
  encodeEventTopics,
  getAddress,
  parseAbiParameters,
  type Address,
  type Hex,
  type PublicClient,
} from 'viem'

import {
  assertCoordinatorAttemptReusable,
  invokeConcurrentOperations,
  settleBuyerReceipt,
} from '../src/coordinator.js'
import type { PreparedBuyer } from '../src/launch-execution.js'
import { curveAbi } from '../src/pons-abi.js'

const curve = getAddress('0x3333333333333333333333333333333333333333')
const buyerA = getAddress('0x1111111111111111111111111111111111111111')
const hashA = `0x${'aa'.repeat(32)}` as Hex

test('invokes every independent send before awaiting any result', async () => {
  const started: string[] = []
  const release: Array<() => void> = []
  const operations = ['buyerA', 'buyerB', 'buyerC', 'buyerD'].map((id) => () => new Promise<string>((resolve) => {
    started.push(id)
    release.push(() => resolve(`${id}-hash`))
    if (release.length === 4) release.forEach((finish) => finish())
  }))
  const settling = invokeConcurrentOperations(operations)

  assert.deepEqual(started, ['buyerA', 'buyerB', 'buyerC', 'buyerD'])
  const settled = await settling
  assert.deepEqual(settled.map((entry) => entry.status), [
    'fulfilled', 'fulfilled', 'fulfilled', 'fulfilled',
  ])
})

test('preserves one ambiguous send while collecting a sibling hash without retrying', async () => {
  const attempts = new Map<string, number>()
  const settled = await invokeConcurrentOperations([
    () => {
      attempts.set('buyerA', (attempts.get('buyerA') ?? 0) + 1)
      return Promise.reject(new Error('request timed out after submission'))
    },
    () => {
      attempts.set('buyerB', (attempts.get('buyerB') ?? 0) + 1)
      return Promise.resolve('buyerB-hash')
    },
  ])

  assert.deepEqual([...attempts.values()], [1, 1])
  assert.equal(settled[0]?.status, 'rejected')
  assert.equal(settled[1]?.status, 'fulfilled')
  if (settled[1]?.status === 'fulfilled') assert.equal(settled[1].value, 'buyerB-hash')
})

test('settles a Pons partial fill against its requested-input price bound and refund', () => {
  const plan = buyerPlan(20n)
  const receipt = {
    transactionHash: hashA,
    blockNumber: 46n,
    status: 'success',
    logs: [buyLog(buyerA, buyerA, 10n, 400n), refundLog(buyerA, 10n)],
  } as unknown as Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  const result = settleBuyerReceipt({ plan, hash: hashA, receipt, curve })

  assert.equal(result.status, 'confirmed')
  assert.equal(result.minimumOutput, '500')
  assert.equal(result.requestedInputWei, '20')
  assert.equal(result.actualInputWei, '10')
  assert.equal(result.tokensReceived, '400')
  assert.equal(result.refundWei, '10')
})

test('rejects refunds attributed to a different CurveBuy buyer', () => {
  const plan = buyerPlan(20n)
  const receipt = {
    transactionHash: hashA,
    blockNumber: 47n,
    status: 'success',
    logs: [
      buyLog(buyerA, buyerA, 10n, 400n),
      refundLog(getAddress('0x2222222222222222222222222222222222222222'), 10n),
    ],
  } as unknown as Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  const result = settleBuyerReceipt({ plan, hash: hashA, receipt, curve })

  assert.equal(result.status, 'failed')
  assert.match(result.error ?? '', /orphan buyer refund/)
})

test('restart guard distinguishes a marked pre-send checkpoint from legacy ambiguity', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pons-restart-'))
  const path = join(directory, 'result.json')
  const handoff = { launchTransaction: hashA }
  const { writeJson } = await import('../src/io.js')
  try {
    await writeJson(path, {
      handoff,
      confirmLive: true,
      result: {
        status: 'blocked',
        submissionStarted: false,
        buyers: [{ status: 'prepared' }],
      },
    })
    await assert.doesNotReject(assertCoordinatorAttemptReusable(path, handoff))

    await writeJson(path, {
      handoff,
      confirmLive: true,
      result: { status: 'blocked', buyers: [{ status: 'prepared' }] },
    })
    await assert.rejects(assertCoordinatorAttemptReusable(path, handoff), /ambiguous submission boundary/)

    await writeJson(path, {
      handoff,
      confirmLive: true,
      result: { status: 'ambiguous', submissionStarted: true, buyers: [{ status: 'prepared' }] },
    })
    await assert.rejects(assertCoordinatorAttemptReusable(path, handoff), /ambiguous submission boundary/)

    await writeJson(path, {
      handoff,
      confirmLive: false,
      result: { status: 'partial', buyers: [{ status: 'prepared', transaction: hashA }] },
    })
    await assert.rejects(assertCoordinatorAttemptReusable(path, handoff), /ambiguous submission boundary/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('serialized JSON checkpoints retain the aggregate buyer result', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pons-checkpoint-'))
  const path = join(directory, 'result.json')
  const artifact: { buyers: Array<{ id: string; transaction: string }> } = { buyers: [] }
  try {
    await Promise.all(['buyerA', 'buyerB', 'buyerC', 'buyerD'].map(async (id, index) => {
      artifact.buyers[index] = { id, transaction: `${id}-hash` }
      const { writeJson } = await import('../src/io.js')
      await writeJson(path, artifact)
    }))
    const saved = JSON.parse(await readFile(path, 'utf8')) as typeof artifact
    assert.deepEqual(saved.buyers.map((buyer) => buyer.id), ['buyerA', 'buyerB', 'buyerC', 'buyerD'])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

function buyerPlan(amountWei: bigint): Parameters<typeof settleBuyerReceipt>[0]['plan'] {
  const buyer: PreparedBuyer = {
    id: 'buyerA',
    account: { address: buyerA } as PreparedBuyer['account'],
    signer: buyerA,
    recipient: buyerA,
    amountWei,
    slippageBps: 1000,
    calldataTemplate: '0x1234',
  }
  return {
    buyer,
    quote: {
      requestedInput: amountWei,
      actualInput: amountWei,
      tokensOut: 1000n,
      refund: 0n,
      baseFee: 0n,
      creatorTax: 0n,
      snipeTax: 0n,
      clamped: false,
    },
    minimumOutput: 500n,
    data: '0x1234',
    feeBps: 100n,
    creatorTaxBps: 0n,
    gasEstimate: 30_000n,
  }
}

function buyLog(buyer: Address, recipient: Address, quoteIn: bigint, tokensOut: bigint) {
  return {
    address: curve,
    topics: encodeEventTopics({
      abi: curveAbi,
      eventName: 'CurveBuy',
      args: { buyer, recipient },
    }),
    data: encodeAbiParameters(
      parseAbiParameters('uint256 quoteIn, uint256 tokensOut, uint256 fee, uint256 tax'),
      [quoteIn, tokensOut, 0n, 0n],
    ),
  }
}

function refundLog(buyer: Address, refund: bigint) {
  return {
    address: curve,
    topics: encodeEventTopics({ abi: curveAbi, eventName: 'CurveBuyRefunded', args: { buyer } }),
    data: encodeAbiParameters(parseAbiParameters('uint256 refund'), [refund]),
  }
}
