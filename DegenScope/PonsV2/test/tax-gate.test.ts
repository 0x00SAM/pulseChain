import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress, type Address, type PublicClient } from 'viem'

import { assertRecipientsNonExempt, HeadFeed, waitForAllZeroTaxes } from '../src/tax-gate.js'

const curve = getAddress('0x3333333333333333333333333333333333333333')
const recipients = [
  getAddress('0x1111111111111111111111111111111111111111'),
  getAddress('0x2222222222222222222222222222222222222222'),
]
const wssKeys = ['ROBINHOOD_RPC_WSS', 'ROBINHOOD_WSS_URL', 'ROBINHOOD_WSS_URL2', 'ROBINHOOD_WSS_URL3']

function clearWssEnvironment(): () => void {
  const previous = new Map(wssKeys.map((key) => [key, process.env[key]]))
  for (const key of wssKeys) delete process.env[key]
  return () => {
    for (const key of wssKeys) {
      const value = previous.get(key)
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
}

function fakeClient(handlers: {
  getBlockNumber: () => Promise<bigint>
  readContract: (request: { functionName: string; args?: readonly unknown[]; blockNumber?: bigint }) => Promise<unknown>
}): PublicClient {
  return handlers as unknown as PublicClient
}

test('requires live non-exempt reads for every distinct recipient', async () => {
  const checked: Address[] = []
  const client = fakeClient({
    getBlockNumber: async () => 20n,
    readContract: async ({ functionName, args }) => {
      assert.equal(functionName, 'snipeTaxExempt')
      const recipient = args?.[0] as Address
      checked.push(recipient)
      return false
    },
  })

  await assertRecipientsNonExempt({ client, curve, recipients: [recipients[0]!, recipients[1]!, recipients[0]!] })
  assert.equal(new Set(checked.map((value) => value.toLowerCase())).size, 2)
  await assert.rejects(assertRecipientsNonExempt({
    client: fakeClient({
      getBlockNumber: async () => 20n,
      readContract: async ({ args }) => args?.[0] === recipients[1],
    }),
    curve,
    recipients,
  }), /unexpectedly exempt/)
  await assert.rejects(assertRecipientsNonExempt({
    client: fakeClient({
      getBlockNumber: async () => 20n,
      readContract: async () => { throw new Error('selector unavailable') },
    }),
    curve,
    recipients,
  }), /read is unavailable/)
})

test('bypasses viem block-number caching in the HTTP head poll', async () => {
  const restore = clearWssEnvironment()
  const requests: Array<{ cacheTime?: number }> = []
  const client = fakeClient({
    getBlockNumber: async (parameters?: { cacheTime?: number }) => {
      requests.push(parameters ?? {})
      return 10n
    },
    readContract: async () => 0n,
  })
  const feed = new HeadFeed(client)
  try {
    await feed.start()
    assert.deepEqual(requests, [{ cacheTime: 0 }])
  } finally {
    feed.stop()
    restore()
  }
})

test('reads all taxes at the first changed head and releases only when all are zero', async () => {
  const restore = clearWssEnvironment()
  let head = 10n
  const taxReadBlocks: bigint[] = []
  const client = fakeClient({
    getBlockNumber: async () => head++,
    readContract: async ({ functionName, blockNumber }) => {
      assert.equal(functionName, 'currentSnipeTaxBps')
      assert.ok(blockNumber !== undefined)
      taxReadBlocks.push(blockNumber)
      return blockNumber >= 11n ? 0n : 500n
    },
  })
  const feed = new HeadFeed(client)
  try {
    await feed.start()
    const result = await waitForAllZeroTaxes({
      feed,
      curve,
      recipients,
      launchTimestamp: BigInt(Math.floor(Date.now() / 1000)),
      liveWindowSeconds: 1n,
      taxWaitOverrideSeconds: 10,
    })
    assert.equal(result.blockNumber, 11n)
    assert.deepEqual(taxReadBlocks, [10n, 10n, 11n, 11n])
  } finally {
    feed.stop()
    restore()
  }
})

test('reads WSS-head taxes through the WSS state client without an HTTP head barrier', async () => {
  let httpHeadReads = 0
  let taxReads = 0
  const httpClient = fakeClient({
    getBlockNumber: async () => {
      httpHeadReads += 1
      return 10n
    },
    readContract: async () => { throw new Error('Tax reads must use the WSS state client') },
  })
  const wssStateClient = fakeClient({
    getBlockNumber: async () => { throw new Error('Do not poll the WSS head again') },
    readContract: async ({ functionName, blockNumber }) => {
      assert.equal(functionName, 'currentSnipeTaxBps')
      assert.equal(blockNumber, 11n)
      taxReads += 1
      return 0n
    },
  })
  const feed = {
    mode: 'wss',
    latest: () => 11n,
    next: async (after: bigint) => after < 11n ? 11n : undefined,
    failure: () => undefined,
    stateClient: () => wssStateClient,
  } as unknown as HeadFeed

  const result = await waitForAllZeroTaxes({
    feed,
    curve,
    recipients,
    launchTimestamp: BigInt(Math.floor(Date.now() / 1000)),
    liveWindowSeconds: 1n,
    taxWaitOverrideSeconds: 10,
  })

  assert.equal(result.blockNumber, 11n)
  assert.equal(httpHeadReads, 0)
  assert.equal(taxReads, recipients.length)
})

test('does not let a changing head extend the bounded tax wait', async () => {
  const client = fakeClient({
    getBlockNumber: async () => 40n,
    readContract: async () => 100n,
  })
  const feed = {
    mode: 'http',
    latest: (() => {
      let head = 40n
      return () => head++
    })(),
    next: async (after: bigint) => after + 1n,
    failure: () => undefined,
    stateClient: () => client,
  } as unknown as HeadFeed

  await assert.rejects(waitForAllZeroTaxes({
    feed,
    curve,
    recipients,
    launchTimestamp: BigInt(Math.floor(Date.now() / 1000)) - 10n,
    liveWindowSeconds: 1n,
  }), /timed out/)
})

test('times out without a zero-tax read; elapsed time does not release the gate', async () => {
  const restore = clearWssEnvironment()
  const client = fakeClient({
    getBlockNumber: async () => 40n,
    readContract: async () => 100n,
  })
  const feed = new HeadFeed(client)
  try {
    await feed.start()
    await assert.rejects(waitForAllZeroTaxes({
      feed,
      curve,
      recipients,
      launchTimestamp: BigInt(Math.floor(Date.now() / 1000)) - 10n,
      liveWindowSeconds: 1n,
    }), /timed out/)
  } finally {
    feed.stop()
    restore()
  }
})
