import { keccak256, getAddress, type Address, type Hex, type PublicClient } from 'viem'
import type { LocalAccount } from 'viem/accounts'

import { factoryAbi } from './pons-abi.js'
import {
  launchConfigId,
  NATIVE_PAIR_TOKEN,
  PONS_V2_FACTORY,
  PONS_V2_LAUNCH_AND_BUY,
  PONS_V2_RUNTIME_HASHES,
  ROBINHOOD_CHAIN_ID,
  type LaunchConfig,
} from './network.js'

export type LaunchPreflight = {
  launchFee: bigint
  maxCreatorTaxBps: bigint
  snipeTaxStartBps: bigint
  snipeTaxSeconds: bigint
  expectedEconomics: Hex
  launchSupply: bigint
  curveFeeBps: bigint
  phantomQuote: bigint
  graduationThreshold: bigint
}

export type ResolvedBuyer = {
  id: string
  account: LocalAccount
  signer: Address
  recipient: Address
  amountWei: bigint
  slippageBps: number
}

export async function assertPonsRuntime(client: PublicClient): Promise<void> {
  const chainId = await client.getChainId()
  if (chainId !== ROBINHOOD_CHAIN_ID) {
    throw new Error(`Wrong chain: expected ${ROBINHOOD_CHAIN_ID}, got ${chainId}`)
  }
  await Promise.all(Object.entries(PONS_V2_RUNTIME_HASHES).map(async ([rawAddress, expected]) => {
    const address = getAddress(rawAddress)
    const code = await client.getBytecode({ address })
    if (!code || code === '0x') throw new Error(`Pons runtime code missing at ${address}`)
    if (keccak256(code).toLowerCase() !== expected.toLowerCase()) {
      throw new Error(`Pons runtime identity mismatch at ${address}`)
    }
  }))
  const forwarder = await client.readContract({
    address: PONS_V2_FACTORY,
    abi: factoryAbi,
    functionName: 'launchForwarder',
  })
  if (getAddress(forwarder) !== PONS_V2_LAUNCH_AND_BUY) {
    throw new Error('Factory launchForwarder differs from the pinned Pons route')
  }
}

export async function validateLaunchPreflight(params: {
  client: PublicClient
  creator: Address
  creatorAccount: LocalAccount
  config: LaunchConfig
  buyers: readonly ResolvedBuyer[]
  creatorBuyRecipient: Address
}): Promise<LaunchPreflight> {
  const { client, creator, config } = params
  await assertPonsRuntime(client)
  if (getAddress(params.creatorAccount.address) !== getAddress(creator)) {
    throw new Error('Creator account does not match the launch sender')
  }
  const id = launchConfigId(config.launchConfigId)
  const [count, canLaunch, launchFee, maxCreatorTaxBps, snipeTaxStartBps, snipeTaxSeconds, launchConfig, economics] = await Promise.all([
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'launchConfigCount' }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'canLaunch', args: [creator] }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'launchFee' }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'maxCreatorTaxBps' }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxStartBps' }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxSeconds' }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'getLaunchConfig', args: [id] }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'previewLaunchEconomics', args: [id, NATIVE_PAIR_TOKEN] }),
  ])
  if (id >= count) throw new Error('Configured Pons launchConfigId does not exist')
  if (!canLaunch) throw new Error('Creator is not permitted to launch through the Pons factory')
  if (!launchConfig.enabled) throw new Error('Configured Pons launch configuration is disabled')
  if (BigInt(config.creatorTaxBps) > maxCreatorTaxBps) {
    throw new Error('Configured creator tax exceeds the live Pons maximum')
  }
  if (snipeTaxSeconds <= 0n || snipeTaxStartBps < 0n || snipeTaxStartBps >= 10_000n) {
    throw new Error('Live Pons snipe-tax settings are invalid')
  }
  if (BigInt(launchConfig.curveFeeBps) + BigInt(config.creatorTaxBps) >= 10_000n) {
    throw new Error('Live curve fee and configured creator tax leave no buy input')
  }
  if (getAddress(config.creatorFeeRecipient) === NATIVE_PAIR_TOKEN) {
    throw new Error('Creator fee recipient cannot be zero')
  }
  if (/^0x0{64}$/i.test(config.salt)) throw new Error('Launch salt must be nonzero and operator-controlled')
  if (params.buyers.length !== config.coordinator.buyers.length) {
    throw new Error('Prepared buyer set does not match launch configuration')
  }

  const automaticExemptions = new Set([
    creator.toLowerCase(),
    getAddress(config.creatorFeeRecipient).toLowerCase(),
    getAddress(params.creatorBuyRecipient).toLowerCase(),
  ])
  for (const buyer of params.buyers) {
    if (automaticExemptions.has(buyer.recipient.toLowerCase())) {
      throw new Error(`Buyer ${buyer.id} recipient overlaps an automatic launch exemption`)
    }
  }

  const creatorQuoteIn = BigInt(config.coordinator.creatorBuy?.amountWei ?? '0')
  if (creatorQuoteIn <= 0n) throw new Error('Creator opening-buy amount must be positive')
  const launchValue = launchFee + creatorQuoteIn
  const [creatorBalance, buyerBalances] = await Promise.all([
    client.getBalance({ address: creator }),
    Promise.all(params.buyers.map((buyer) => client.getBalance({ address: buyer.signer }))),
  ])
  if (creatorBalance < launchValue) throw new Error('Creator balance does not cover launch fee and opening buy')
  for (const [index, buyer] of params.buyers.entries()) {
    if ((buyerBalances[index] ?? 0n) < buyer.amountWei) {
      throw new Error(`Buyer ${buyer.id} balance does not cover its configured ETH input`)
    }
  }

  return {
    launchFee,
    maxCreatorTaxBps,
    snipeTaxStartBps,
    snipeTaxSeconds,
    expectedEconomics: economics,
    launchSupply: BigInt(launchConfig.supply),
    curveFeeBps: BigInt(launchConfig.curveFeeBps),
    phantomQuote: BigInt(launchConfig.phantomQuote),
    graduationThreshold: BigInt(launchConfig.graduationThreshold),
  }
}
