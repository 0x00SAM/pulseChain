import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress } from 'viem'
import sdk from '../src/sdk.js'
import { buildExactEthBuy } from '../src/router.js'

test('Robinhood SDK registry exposes both official Instant Launch variants', () => {
  const on = sdk.getInstantLaunchAddresses(4663, { creatorFeesEnabled: true })
  const off = sdk.getInstantLaunchAddresses(4663, { creatorFeesEnabled: false })
  assert.equal(on?.liquidityLauncher, getAddress('0xe050309b2F42cD5f788aB6eE1a07467770C03BF7'))
  assert.equal(on?.strategy, getAddress('0xF0C0a0f3a0c09023c8E4747DEED996FE8648e85e'))
  assert.equal(off?.strategy, getAddress('0x3fe607E7236DDa841bC805dDe8821339f012dcE3'))
})

test('Instant Launch pool key is native ETH/token, hookless, fee 2500, spacing 60', () => {
  const token = getAddress('0x48D2DF8824836b657b996c3f7C24015A0475347F')
  assert.deepEqual(sdk.getInstantLaunchPoolKey(token), { currency0: getAddress('0x0000000000000000000000000000000000000000'), currency1: token, fee: 2500, tickSpacing: 60, hooks: getAddress('0x0000000000000000000000000000000000000000') })
  assert.match(sdk.getInstantLaunchPoolId(token), /^0x[0-9a-f]{64}$/)
})

test('creator buy builder emits the official Universal Router V4_SWAP command', () => {
  const token = getAddress('0x48D2DF8824836b657b996c3f7C24015A0475347F')
  const tx = buildExactEthBuy({ poolKey: sdk.getInstantLaunchPoolKey(token), exactAmountIn: 1_000_000_000_000_000n, amountOutMinimum: 1n, recipient: token, deadline: 1_893_456_000n })
  assert.equal(tx.to, getAddress('0x8876789976dEcBfCbBbe364623C63652db8C0904'))
  assert.equal(tx.data.slice(0, 10), '0x3593564c')
  assert.equal(tx.value, 1_000_000_000_000_000n)
  assert.equal(tx.data.includes('0000000000000000000000000000000000000000000000000000000000000010'), true)
})
