import { createWalletClient, http, type Address, type Hex, type PublicClient } from 'viem'
import type { LocalAccount } from 'viem/accounts'

import { buildExactEthBuy } from './router.js'
import { quoteInstantLaunchBuy, type V4PoolKey } from './sdk.js'
import { V4_QUOTER } from './instant.js'
import { ROBINHOOD_CHAIN, rpcUrl, type CoordinatorConfig, type LaunchConfig } from './network.js'
import { assertHandoffStructure, type VerifiedLaunchHandoff } from './handoff.js'
import { signerAccountForAlias } from './signers.js'

export type BuyerConfig = NonNullable<LaunchConfig['coordinator']>['buyers'][number]

export type BuyerPlan = {
  id: string
  signer: Address
  recipient: Address
  amountInWei: bigint
  expectedAmountOut: bigint
  amountOutMinimum: bigint
  deadline: bigint
  tx: { to: Address; data: Hex; value: bigint }
}

export type BuyerExecutionResult = {
  id: string
  status: 'simulated' | 'confirmed' | 'failed'
  signer: Address
  recipient: Address
  amountInWei: string
  expectedAmountOut?: string
  amountOutMinimum?: string
  gasEstimate?: string
  transaction?: Hex
  error?: string
}

export type CoordinatorRunResult = {
  status: 'disabled' | 'completed' | 'creatorFailed'
  creatorGateCompleted: boolean
  creator?: BuyerExecutionResult
  buyers: readonly BuyerExecutionResult[]
  totalInputWei: string
  error?: string
}

export function minimumOutputForBps(amountOut: bigint, slippageBps: number): bigint {
  if (amountOut <= 0n) throw new Error('Quoted output must be positive')
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps >= 10_000) throw new Error('Invalid slippageBps')
  const minimum = (amountOut * BigInt(10_000 - slippageBps)) / 10_000n
  if (minimum <= 0n) throw new Error('Minimum output must be positive')
  return minimum
}

export function buildBuyerPlan(params: {
  handoff: Pick<VerifiedLaunchHandoff, 'token' | 'poolId' | 'poolKey'>
  buyer: BuyerConfig
  signer: Address
  quotedAmountOut: bigint
  nowSeconds: number
}): BuyerPlan {
  const amountInWei = BigInt(params.buyer.amountWei)
  const recipient = params.buyer.recipient === 'self' ? params.signer : params.buyer.recipient as Address
  const deadline = BigInt(Math.floor(params.nowSeconds) + params.buyer.deadlineSeconds)
  if (deadline <= BigInt(Math.floor(params.nowSeconds))) throw new Error(`Buyer ${params.buyer.id} deadline is expired`)
  const amountOutMinimum = minimumOutputForBps(params.quotedAmountOut, params.buyer.slippageBps)
  const tx = buildExactEthBuy({
    poolKey: params.handoff.poolKey as V4PoolKey,
    exactAmountIn: amountInWei,
    amountOutMinimum,
    recipient,
    deadline,
  })
  return {
    id: params.buyer.id,
    signer: params.signer,
    recipient,
    amountInWei,
    expectedAmountOut: params.quotedAmountOut,
    amountOutMinimum,
    deadline,
    tx,
  }
}

export async function planBuyer(
  client: PublicClient,
  handoff: Pick<VerifiedLaunchHandoff, 'token' | 'poolId' | 'poolKey'>,
  buyer: BuyerConfig,
  signer: Address,
): Promise<BuyerPlan> {
  const amountInWei = BigInt(buyer.amountWei)
  const quote = await quoteInstantLaunchBuy(client, { v4Quoter: V4_QUOTER, token: handoff.token as Address, exactAmountInWei: amountInWei })
  return buildBuyerPlan({ handoff, buyer, signer, quotedAmountOut: quote.amountOut, nowSeconds: Math.floor(Date.now() / 1000) })
}

export async function executeBuyer(params: {
  client: PublicClient
  buyer: BuyerPlan
  account: LocalAccount
  confirmLive: boolean
}): Promise<BuyerExecutionResult> {
  const { client, buyer, account } = params
  const gas = await client.estimateGas({ account: account.address, to: buyer.tx.to, data: buyer.tx.data, value: buyer.tx.value })
  const gasPrice = await client.getGasPrice()
  const balance = await client.getBalance({ address: account.address })
  const required = buyer.tx.value + gas * gasPrice
  if (balance < required) throw new Error(`Buyer ${buyer.id} has insufficient ETH for input and gas`)
  await client.call({ account: account.address, to: buyer.tx.to, data: buyer.tx.data, value: buyer.tx.value })
  const base = {
    id: buyer.id,
    signer: buyer.signer,
    recipient: buyer.recipient,
    amountInWei: buyer.amountInWei.toString(),
    expectedAmountOut: buyer.expectedAmountOut.toString(),
    amountOutMinimum: buyer.amountOutMinimum.toString(),
    gasEstimate: gas.toString(),
  }
  if (!params.confirmLive) return { ...base, status: 'simulated' }
  const wallet = createWalletClient({ account, chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
  const hash = await wallet.sendTransaction({ account, to: buyer.tx.to, data: buyer.tx.data, value: buyer.tx.value, chain: ROBINHOOD_CHAIN })
  const receipt = await client.waitForTransactionReceipt({ hash })
  if (receipt.status !== 'success') return { ...base, status: 'failed', transaction: hash, error: 'Transaction receipt failed' }
  return { ...base, status: 'confirmed', transaction: hash }
}

export async function runSecondaryBatch(params: {
  client: PublicClient
  handoff: Pick<VerifiedLaunchHandoff, 'token' | 'poolId' | 'poolKey'>
  buyers: readonly BuyerConfig[]
  confirmLive: boolean
}): Promise<readonly BuyerExecutionResult[]> {
  const operations = params.buyers.map(async (buyer): Promise<BuyerExecutionResult> => {
    let account: LocalAccount | undefined
    try {
      account = signerAccountForAlias(buyer.signer)
      const plan = await planBuyer(params.client, params.handoff, buyer, account.address)
      return await executeBuyer({ client: params.client, buyer: plan, account, confirmLive: params.confirmLive })
    } catch (error) {
      return {
        id: buyer.id,
        status: 'failed',
        signer: account?.address ?? '0x0000000000000000000000000000000000000000',
        recipient: buyer.recipient === 'self' ? account?.address ?? '0x0000000000000000000000000000000000000000' : buyer.recipient as Address,
        amountInWei: buyer.amountWei,
        error: error instanceof Error ? error.message : 'Unknown buyer failure',
      }
    }
  })
  return Promise.all(operations)
}

export async function runCoordinator(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  config: CoordinatorConfig
  confirmLive: boolean
}): Promise<CoordinatorRunResult> {
  assertHandoffStructure(params.handoff)
  if (!params.config.enabled) return { status: 'disabled', creatorGateCompleted: false, buyers: [], totalInputWei: '0' }
  const totalInput = params.config.buyers.reduce((sum, buyer) => sum + BigInt(buyer.amountWei), 0n)
  const executeSecondary = () => runSecondaryBatch({ client: params.client, handoff: params.handoff, buyers: params.config.buyers, confirmLive: params.confirmLive })
  if (params.handoff.creatorBuy.mode === 'inLaunch') {
    const secondary = await executeSecondary()
    return {
      status: 'completed',
      creatorGateCompleted: true,
      creator: {
        id: 'creator',
        status: 'confirmed',
        signer: params.handoff.creator as Address,
        recipient: params.handoff.creator as Address,
        amountInWei: params.handoff.creatorBuy.amountInWei,
        transaction: params.handoff.launchTransaction as Hex,
      },
      buyers: secondary,
      totalInputWei: totalInput.toString(),
    }
  }
  if (params.config.creatorBuy.mode !== 'postLaunch' || params.config.creatorBuy.signer === undefined || params.config.creatorBuy.amountWei === undefined) {
    throw new Error('Post-launch handoff requires postLaunch creator configuration')
  }
  const creatorAccount = signerAccountForAlias(params.config.creatorBuy.signer)
  if (creatorAccount.address.toLowerCase() !== params.handoff.creator.toLowerCase()) throw new Error('Creator signer does not match handoff creator')
  if (params.handoff.creatorBuy.status === 'confirmed') {
    const secondary = await executeSecondary()
    return { status: 'completed', creatorGateCompleted: true, buyers: secondary, totalInputWei: totalInput.toString() }
  }
  const creatorBuyer: BuyerConfig = {
    id: 'creator',
    signer: params.config.creatorBuy.signer,
    amountWei: params.config.creatorBuy.amountWei,
    slippageBps: params.config.creatorBuy.slippageBps,
    recipient: params.config.creatorBuy.recipient,
    deadlineSeconds: params.config.creatorBuy.deadlineSeconds,
  }
  try {
    const creatorPlan = await planBuyer(params.client, params.handoff, creatorBuyer, creatorAccount.address)
    const creator = await executeBuyer({ client: params.client, buyer: creatorPlan, account: creatorAccount, confirmLive: params.confirmLive })
    if (creator.status === 'failed') throw new Error(creator.error ?? 'Creator buy failed')
    const secondary = await executeSecondary()
    return { status: 'completed', creatorGateCompleted: true, creator, buyers: secondary, totalInputWei: (totalInput + creatorPlan.amountInWei).toString() }
  } catch (error) {
    if (params.config.abortSecondaryOnCreatorFailure) {
      return { status: 'creatorFailed', creatorGateCompleted: false, buyers: [], totalInputWei: totalInput.toString(), error: error instanceof Error ? error.message : 'Creator buy failed' }
    }
    const secondary = await executeSecondary()
    return { status: 'creatorFailed', creatorGateCompleted: false, buyers: secondary, totalInputWei: totalInput.toString(), error: error instanceof Error ? error.message : 'Creator buy failed' }
  }
}

export async function runSettled<T>(operations: readonly (() => Promise<T>)[]): Promise<PromiseSettledResult<T>[]> {
  return Promise.allSettled(operations.map((operation) => operation()))
}

export async function executeCreatorFirst<T>(params: {
  mode: 'inLaunch' | 'postLaunch'
  abortOnFailure: boolean
  executeCreator?: () => Promise<{ status: 'simulated' | 'confirmed' }>
  executeSecondary: () => Promise<T>
}): Promise<{ creatorGateCompleted: boolean; secondary: T }> {
  if (params.mode === 'postLaunch') {
    if (!params.executeCreator) throw new Error('Post-launch creator execution is required')
    try {
      const result = await params.executeCreator()
      if (result.status !== 'simulated' && result.status !== 'confirmed') throw new Error('Creator buy did not complete')
    } catch (error) {
      if (params.abortOnFailure) throw error
      return { creatorGateCompleted: false, secondary: await params.executeSecondary() }
    }
  }
  return { creatorGateCompleted: true, secondary: await params.executeSecondary() }
}
