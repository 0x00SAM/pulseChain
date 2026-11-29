import { createRequire } from 'node:module'
import { encodeAbiParameters, encodeFunctionData, type Address, type Hex } from 'viem'
import type { V4PoolKey } from './sdk.js'

const require = createRequire(import.meta.url)
const v4 = require('@uniswap/v4-sdk') as typeof import('@uniswap/v4-sdk')

const UNIVERSAL_ROUTER_ABI = [{
  type: 'function',
  name: 'execute',
  stateMutability: 'payable',
  inputs: [
    { name: 'commands', type: 'bytes' },
    { name: 'inputs', type: 'bytes[]' },
    { name: 'deadline', type: 'uint256' },
  ],
  outputs: [],
}] as const

const NATIVE: Address = '0x0000000000000000000000000000000000000000'

export const UNIVERSAL_ROUTER: Address = '0x8876789976dEcBfCbBbe364623C63652db8C0904'

export const PERMIT2: Address = '0x000000000022D473030F116dDEE9F6B43aC78BA3'

function buildExactEthBuyActions(params: {
  poolKey: V4PoolKey
  exactAmountIn: bigint
  amountOutMinimum: bigint
  recipient: Address
}): Hex {
  if (params.exactAmountIn <= 0n) throw new Error('Exact ETH input must be positive')
  if (params.amountOutMinimum <= 0n) throw new Error('amountOutMinimum must be explicit and positive')
  const planner = new v4.V4Planner()
  planner.addAction(v4.Actions.SWAP_EXACT_IN_SINGLE, [{
    poolKey: params.poolKey,
    zeroForOne: true,
    amountIn: params.exactAmountIn.toString(),
    amountOutMinimum: params.amountOutMinimum.toString(),
    hookData: '0x',
  }], v4.URVersion.V2_0)
  planner.addAction(v4.Actions.SETTLE, [NATIVE, params.exactAmountIn.toString(), true], v4.URVersion.V2_0)
  planner.addAction(v4.Actions.TAKE, [params.poolKey.currency1, params.recipient, '0'], v4.URVersion.V2_0)
  return planner.finalize() as Hex
}

/** Encodes the complete route expected by the official UniversalRouterStrategy. */
export function buildExactEthBuyRoute(params: {
  poolKey: V4PoolKey
  exactAmountIn: bigint
  amountOutMinimum: bigint
  recipient: Address
  deadline: bigint
}): Hex {
  return encodeAbiParameters(
    [
      { name: 'commands', type: 'bytes' },
      { name: 'inputs', type: 'bytes[]' },
      { name: 'deadline', type: 'uint256' },
    ],
    ['0x10', [buildExactEthBuyActions(params)], params.deadline],
  )
}

export function buildExactEthBuy(params: {
  poolKey: V4PoolKey
  exactAmountIn: bigint
  amountOutMinimum: bigint
  recipient: Address
  deadline: bigint
}): { to: Address; data: Hex; value: bigint } {
  const actions = buildExactEthBuyActions(params)
  return {
    to: UNIVERSAL_ROUTER,
    data: encodeFunctionData({ abi: UNIVERSAL_ROUTER_ABI, functionName: 'execute', args: ['0x10', [actions], params.deadline] }),
    value: params.exactAmountIn,
  }
}

export function buildExactTokenSell(params: {
  poolKey: V4PoolKey
  exactAmountIn: bigint
  amountOutMinimum: bigint
  recipient: Address
  deadline: bigint
}): { to: Address; data: Hex; value: bigint } {
  if (params.exactAmountIn <= 0n) throw new Error('Exact token input must be positive')
  if (params.amountOutMinimum <= 0n) throw new Error('amountOutMinimum must be explicit and positive')
  const planner = new v4.V4Planner()
  planner.addAction(v4.Actions.SWAP_EXACT_IN_SINGLE, [{
    poolKey: params.poolKey,
    zeroForOne: false,
    amountIn: params.exactAmountIn.toString(),
    amountOutMinimum: params.amountOutMinimum.toString(),
    hookData: '0x',
  }], v4.URVersion.V2_0)
  planner.addAction(v4.Actions.SETTLE, [params.poolKey.currency1, params.exactAmountIn.toString(), true], v4.URVersion.V2_0)
  planner.addAction(v4.Actions.TAKE, [NATIVE, params.recipient, '0'], v4.URVersion.V2_0)
  return {
    to: UNIVERSAL_ROUTER,
    data: encodeFunctionData({ abi: UNIVERSAL_ROUTER_ABI, functionName: 'execute', args: ['0x10', [planner.finalize() as Hex], params.deadline] }),
    value: 0n,
  }
}
