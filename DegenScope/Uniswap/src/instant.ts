import {
  BENEFICIARY_VAULT_ABI,
  buildInstantLaunchTransaction,
  getInstantLaunchAddresses,
  getInstantLaunchPoolId,
  getInstantLaunchPoolKey,
  INSTANT_LAUNCH_INITIAL_TICK,
  INSTANT_LAUNCH_POOL_LP_FEE,
  INSTANT_LAUNCH_POOL_TICK_SPACING,
  INSTANT_LAUNCH_TOTAL_SUPPLY_RAW,
  INSTANT_LAUNCH_STRATEGY_ABI,
  predictInstantLaunchTokenAddressCall,
  quoteInstantLaunchBuyCall,
  type InstantLaunchAddresses,
  type Uerc20Metadata,
} from './sdk.js'
import { encodeFunctionData, getAddress, type Address, type Hex } from 'viem'
import { assertContract, assertRobinhood, type LaunchConfig } from './network.js'
import type { PublicClient } from 'viem'

export const UNIVERSAL_ROUTER: Address = getAddress('0x8876789976dEcBfCbBbe364623C63652db8C0904')
export const V4_QUOTER: Address = getAddress('0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94')
export const POOL_MANAGER: Address = getAddress('0x8366a39CC670B4001A1121B8F6A443A643e40951')
export const POSITION_MANAGER: Address = getAddress('0x58daec3116aae6D93017bAAea7749052E8a04fA7')

export async function instantAddresses(client: PublicClient, creatorFeesEnabled: boolean): Promise<InstantLaunchAddresses> {
  await assertRobinhood(client)
  const addresses = getInstantLaunchAddresses(4663, { creatorFeesEnabled })
  if (!addresses) throw new Error('Official Instant Launch deployment is not registered for Robinhood')
  for (const [label, address] of Object.entries(addresses)) {
    if (typeof address === 'string') await assertContract(client, address as Address, label)
  }
  return addresses
}

export async function predictToken(client: PublicClient, wallet: Address, name: string, symbol: string): Promise<Address> {
  const call = predictInstantLaunchTokenAddressCall({ chainId: 4663, wallet, name, symbol })
  const result = await client.readContract(call)
  return result as Address
}

export function metadata(config: LaunchConfig): Uerc20Metadata {
  return {
    description: config.metadata.description,
    website: config.metadata.website,
    image: config.metadata.image,
    extraData: config.metadata.extraData as Hex,
  }
}

export async function buildLaunch(client: PublicClient, wallet: Address, config: LaunchConfig) {
  const addresses = await instantAddresses(client, config.creatorFeesEnabled)
  await validateStrategy(client, addresses.strategy, addresses.liquidityLauncher)
  const token = await predictToken(client, wallet, config.name, config.symbol)
  const base = {
    chainId: 4663,
    name: config.name,
    symbol: config.symbol,
    predictedTokenAddress: token,
    metadata: metadata(config),
    salt: config.salt as Hex,
  } as const
  const tx = config.creatorFeesEnabled
    ? buildInstantLaunchTransaction({ ...base, creatorFeesEnabled: true, feeBeneficiary: config.feeBeneficiary as Address })
    : buildInstantLaunchTransaction({ ...base, creatorFeesEnabled: false })
  return { addresses, token, tx, poolKey: getInstantLaunchPoolKey(token), poolId: getInstantLaunchPoolId(token) }
}

export async function validateStrategy(client: PublicClient, strategy: Address, expectedLauncher: Address): Promise<void> {
  const checks = [
    ['launcher', expectedLauncher],
    ['initialTick', INSTANT_LAUNCH_INITIAL_TICK],
  ] as const
  for (const [functionName, expected] of checks) {
    const value = await client.readContract({ address: strategy, abi: INSTANT_LAUNCH_STRATEGY_ABI, functionName })
    if (String(value).toLowerCase() !== String(expected).toLowerCase()) throw new Error(`Strategy ${functionName} mismatch: ${String(value)}`)
  }
}

export function quoteCall(token: Address, exactAmountInWei: bigint) {
  return quoteInstantLaunchBuyCall({ v4Quoter: V4_QUOTER, token, exactAmountInWei })
}

export function beneficiaryClaimData(tokenId: bigint, minNative: bigint, minToken: bigint): Hex {
  return encodeFunctionData({ abi: BENEFICIARY_VAULT_ABI, functionName: 'claim', args: [tokenId, minNative, minToken] })
}

export async function beneficiaryAmounts(client: PublicClient, tokenId: bigint): Promise<readonly [bigint, bigint]> {
  return client.readContract({ address: getAddress('0x587D2fDDDF14F6f84022b51e8c3a473eB88C4544'), abi: BENEFICIARY_VAULT_ABI, functionName: 'amounts', args: [tokenId] })
}
