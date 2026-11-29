import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeAbiParameters, getAddress } from 'viem'
import { calculateInstantLaunchBuyOutput } from '../src/instant-math.js'
import { buildExactEthBuyRoute } from '../src/router.js'
import { encodeUniversalRouterStrategyConfig } from '../src/atomic.js'
import { getInstantLaunchPoolKey } from '../src/sdk.js'

test('official Instant Launch math reproduces the live 0.0001 ETH buy', () => {
  const output = calculateInstantLaunchBuyOutput({
    exactAmountIn: 100_000_000_000_000n,
    initialTick: 198_060,
  })
  assert.equal(output, 39_820_074_277_728_894_157_502n)
})

test('atomic route uses exact native settlement and explicit token take', () => {
  const token = getAddress('0x48D2DF8824836b657b996c3f7C24015A0475347F')
  const recipient = getAddress('0x1111111111111111111111111111111111111111')
  const amountIn = 100_000_000_000_000n
  const route = buildExactEthBuyRoute({
    poolKey: getInstantLaunchPoolKey(token),
    exactAmountIn: amountIn,
    amountOutMinimum: 1n,
    recipient,
    deadline: 1_893_456_000n,
  })
  assert.match(route, /^0x[0-9a-f]+$/)
  assert.ok(route.length > 10)
  const [commands, inputs, deadline] = decodeAbiParameters([
    { name: 'commands', type: 'bytes' },
    { name: 'inputs', type: 'bytes[]' },
    { name: 'deadline', type: 'uint256' },
  ], route)
  assert.equal(commands, '0x10')
  assert.equal(inputs.length, 1)
  assert.equal(deadline, 1_893_456_000n)
})

test('UniversalRouterStrategy config encodes router, recipient, and route', () => {
  const route = '0x1234'
  const encoded = encodeUniversalRouterStrategyConfig({
    router: getAddress('0x8876789976dEcBfCbBbe364623C63652db8C0904'),
    recipient: getAddress('0x1111111111111111111111111111111111111111'),
    route,
  })
  assert.match(encoded, /^0x[0-9a-f]+$/)
  assert.ok(encoded.includes('1234'))
})
