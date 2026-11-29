import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress } from 'viem'

import { buildBuyerPlan, executeCreatorFirst, minimumOutputForBps, runSettled } from '../src/coordinator.js'
import { getInstantLaunchPoolId, getInstantLaunchPoolKey } from '../src/sdk.js'

const token = getAddress('0x6C28CEeb1D3f344416cBa1D20fE3BcC842d40C9C')
const signer = getAddress('0x1111111111111111111111111111111111111111')
const buyer = {
  id: 'buyerA',
  signer: 'buyerA',
  amountWei: '100000000000000',
  slippageBps: 100,
  recipient: 'self' as const,
  deadlineSeconds: 120,
}
const handoff = {
  token,
  poolId: getInstantLaunchPoolId(token),
  poolKey: getInstantLaunchPoolKey(token),
}

test('builds one exact-input buyer plan with explicit minimum output', () => {
  const plan = buildBuyerPlan({
    handoff,
    buyer,
    signer,
    quotedAmountOut: 1_000_000n,
    nowSeconds: 1_700_000_000,
  })
  assert.equal(plan.amountInWei, 100_000_000_000_000n)
  assert.equal(plan.tx.value, 100_000_000_000_000n)
  assert.equal(plan.amountOutMinimum, 990_000n)
  assert.equal(plan.recipient, signer)
  assert.equal(plan.deadline, 1_700_000_120n)
})

test('computes minimum output with integer basis-point arithmetic', () => {
  assert.equal(minimumOutputForBps(39_820_074_277_728_894_157_502n, 100), 39_421_873_534_951_605_215_926n)
})

test('does not dispatch secondary buyers before a post-launch creator receipt', async () => {
  const order: string[] = []
  const result = await executeCreatorFirst({
    mode: 'postLaunch',
    abortOnFailure: true,
    executeCreator: async () => {
      order.push('creator-start')
      await Promise.resolve()
      order.push('creator-confirmed')
      return { status: 'confirmed' as const }
    },
    executeSecondary: async () => {
      order.push('secondary-start')
      return 'started'
    },
  })
  assert.deepEqual(order, ['creator-start', 'creator-confirmed', 'secondary-start'])
  assert.equal(result.creatorGateCompleted, true)
})

test('runs independent secondary operations with settled results', async () => {
  const results = await runSettled([
    async () => 'buyerA-complete',
    async () => { throw new Error('buyerB failed') },
  ])
  assert.equal(results[0]?.status, 'fulfilled')
  assert.equal(results[1]?.status, 'rejected')
})
