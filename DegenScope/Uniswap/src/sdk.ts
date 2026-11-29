import { createRequire } from 'node:module'

// Node treats the SDK's ESM build as CommonJS because the published package does not set
// `type: module`. The CJS entry is the same official build and exposes the complete API.
const require = createRequire(import.meta.url)
const sdk = require('@uniswap/liquidity-launcher-sdk') as typeof import('@uniswap/liquidity-launcher-sdk')

export type { InstantLaunchAddresses, Uerc20Metadata, V4PoolKey } from '@uniswap/liquidity-launcher-sdk'
export const BENEFICIARY_VAULT_ABI = sdk.BENEFICIARY_VAULT_ABI
export const V4_QUOTER_ABI = sdk.V4_QUOTER_ABI
export const PERMIT2_ABI = sdk.PERMIT2_ABI
export const buildInstantLaunchTransaction = sdk.buildInstantLaunchTransaction
export const getInstantLaunchAddresses = sdk.getInstantLaunchAddresses
export const getInstantLaunchPoolId = sdk.getInstantLaunchPoolId
export const getInstantLaunchPoolKey = sdk.getInstantLaunchPoolKey
export const INSTANT_LAUNCH_INITIAL_TICK = sdk.INSTANT_LAUNCH_INITIAL_TICK
export const INSTANT_LAUNCH_MIN_LAUNCH_TICK = sdk.INSTANT_LAUNCH_MIN_LAUNCH_TICK
export const INSTANT_LAUNCH_POOL_LP_FEE = sdk.INSTANT_LAUNCH_POOL_LP_FEE
export const INSTANT_LAUNCH_POOL_TICK_SPACING = sdk.INSTANT_LAUNCH_POOL_TICK_SPACING
export const INSTANT_LAUNCH_TOTAL_SUPPLY_RAW = sdk.INSTANT_LAUNCH_TOTAL_SUPPLY_RAW
export const INSTANT_LAUNCH_STRATEGY_ABI = sdk.INSTANT_LAUNCH_STRATEGY_ABI
export const predictInstantLaunchTokenAddressCall = sdk.predictInstantLaunchTokenAddressCall
export const quoteInstantLaunchBuyCall = sdk.quoteInstantLaunchBuyCall
export const quoteInstantLaunchBuy = sdk.quoteInstantLaunchBuy
export const getLauncherAddresses = sdk.getLauncherAddresses
export const LIQUIDITY_LAUNCHER_ABI = sdk.LIQUIDITY_LAUNCHER_ABI

export default sdk
