import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress } from 'viem'

import { handoffFromAtomicLaunch, handoffFromDirectLaunch } from '../src/launch-handoff.js'
import { getInstantLaunchPoolId, getInstantLaunchPoolKey } from '../src/sdk.js'

const token = getAddress('0x6C28CEeb1D3f344416cBa1D20fE3BcC842d40C9C')
const launchHash = '0x24352e7d600c19b7d8005a96cdcfb0aab14120b952c22722c091f0c053875107' as const
const creator = getAddress('0x64B0644a37723Dd17117472e6aa34D48682677a4')

test('atomic launch handoff records the creator buy as already confirmed in launch', () => {
  const handoff = handoffFromAtomicLaunch({
    token,
    poolId: getInstantLaunchPoolId(token),
    poolKey: getInstantLaunchPoolKey(token),
    launchHash,
    launchBlock: 28147228n,
    creator,
    amountInWei: 100000000000000n,
  })
  assert.equal(handoff.status, 'verified')
  assert.equal(handoff.creatorBuy.mode, 'inLaunch')
  assert.equal(handoff.creatorBuy.status, 'confirmed')
})

test('direct launch handoff can require a confirmed post-launch creator buy', () => {
  const handoff = handoffFromDirectLaunch({
    token,
    poolId: getInstantLaunchPoolId(token),
    poolKey: getInstantLaunchPoolKey(token),
    launchHash,
    launchBlock: 28147228n,
    creator,
    creatorBuy: { mode: 'postLaunch', amountInWei: 100000000000000n },
  })
  assert.equal(handoff.creatorBuy.mode, 'postLaunch')
  assert.equal(handoff.creatorBuy.status, 'notStarted')
})
