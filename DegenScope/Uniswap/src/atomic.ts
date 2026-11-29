import {
  decodeFunctionData,
  encodeAbiParameters,
  encodeFunctionData,
  getAddress,
  type Address,
  type Hex,
  type PublicClient,
} from 'viem'

import { assertContract, assertRobinhood, type LaunchConfig } from './network.js'
import { buildLaunch } from './instant.js'
import { applySlippageBps, calculateInstantLaunchBuy, } from './instant-math.js'
import { buildExactEthBuyRoute, UNIVERSAL_ROUTER } from './router.js'
import { getLauncherAddresses, LIQUIDITY_LAUNCHER_ABI, type V4PoolKey } from './sdk.js'

const UNIVERSAL_ROUTER_STRATEGY_ABI = [
  {
    type: 'function',
    name: 'launcher',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
  },
] as const

const UNIVERSAL_ROUTER_STRATEGY_CONFIG = [{
  type: 'tuple',
  components: [
    { name: 'router', type: 'address' },
    { name: 'recipient', type: 'address' },
    { name: 'route', type: 'bytes' },
  ],
}] as const

export function encodeUniversalRouterStrategyConfig(params: {
  router: Address
  recipient: Address
  route: Hex
}): Hex {
  return encodeAbiParameters(UNIVERSAL_ROUTER_STRATEGY_CONFIG, [params])
}

export interface AtomicInstantLaunch {
  readonly addresses: Awaited<ReturnType<typeof buildLaunch>>['addresses']
  readonly token: Address
  readonly poolKey: V4PoolKey
  readonly poolId: Hex
  readonly tx: { to: Address; data: Hex; value: bigint; chainId: number }
  readonly atomicBuy: {
    readonly strategy: Address
    readonly router: Address
    readonly recipient: Address
    readonly amountIn: bigint
    readonly expectedAmountOut: bigint
    readonly amountOutMinimum: bigint
    readonly deadline: bigint
    readonly route: Hex
    readonly configData: Hex
  }
}

export async function buildAtomicInstantLaunch(
  client: PublicClient,
  wallet: Address,
  config: LaunchConfig,
): Promise<AtomicInstantLaunch> {
  if (config.atomicBuy?.enabled !== true) throw new Error('atomicBuy.enabled must be true')
  await assertRobinhood(client)
  const base = await buildLaunch(client, wallet, config)
  const launcherAddresses = getLauncherAddresses(4663)
  const strategy = launcherAddresses?.universalRouterStrategy
  if (!strategy) throw new Error('Official Robinhood UniversalRouterStrategy is not registered')
  await assertContract(client, strategy, 'UniversalRouterStrategy')
  await assertContract(client, UNIVERSAL_ROUTER, 'UniversalRouter')
  const launcher = await client.readContract({ address: strategy, abi: UNIVERSAL_ROUTER_STRATEGY_ABI, functionName: 'launcher' })
  if (getAddress(launcher) !== getAddress(base.addresses.liquidityLauncher)) {
    throw new Error(`UniversalRouterStrategy launcher mismatch: ${launcher}`)
  }

  const amountIn = BigInt(config.atomicBuy.ethAmount)
  const recipient = getAddress(config.atomicBuy.recipient)
  const quote = calculateInstantLaunchBuy({ exactAmountIn: amountIn, initialTick: Number(await client.readContract({
    address: base.addresses.strategy,
    abi: [{ type: 'function', name: 'initialTick', stateMutability: 'view', inputs: [], outputs: [{ type: 'int24' }] }] as const,
    functionName: 'initialTick',
  })) })
  const amountOutMinimum = applySlippageBps(quote.amountOut, config.atomicBuy.slippageBps)
  if (amountOutMinimum <= 0n) throw new Error('Atomic buy minimum output is zero')
  const deadline = BigInt(Math.floor(Date.now() / 1000) + config.atomicBuy.deadlineSeconds)
  const route = buildExactEthBuyRoute({
    poolKey: base.poolKey,
    exactAmountIn: amountIn,
    amountOutMinimum,
    recipient,
    deadline,
  })
  const configData = encodeUniversalRouterStrategyConfig({ router: UNIVERSAL_ROUTER, recipient, route })
  const nativeDistribution = encodeFunctionData({
    abi: LIQUIDITY_LAUNCHER_ABI,
    functionName: 'distributeWithNative',
    args: [strategy, configData, config.salt as Hex, amountIn],
  })
  const launch = decodeFunctionData({ abi: LIQUIDITY_LAUNCHER_ABI, data: base.tx.data })
  if (launch.functionName !== 'multicall') throw new Error('Official SDK launch transaction is not a multicall')
  const calls = [...(launch.args[0] as readonly Hex[]), nativeDistribution]
  const data = encodeFunctionData({ abi: LIQUIDITY_LAUNCHER_ABI, functionName: 'multicall', args: [calls] })
  return {
    ...base,
    tx: { to: base.tx.to, data, value: amountIn, chainId: 4663 },
    atomicBuy: {
      strategy,
      router: UNIVERSAL_ROUTER,
      recipient,
      amountIn,
      expectedAmountOut: quote.amountOut,
      amountOutMinimum,
      deadline,
      route,
      configData,
    },
  }
}
