import { createWalletClient, http, type Address, type LocalAccount, type PublicClient, type TransactionReceipt } from 'viem'

import { buildAtomicInstantLaunch, type AtomicInstantLaunch } from './atomic.js'
import { handoffFromAtomicLaunch, handoffFromDirectLaunch } from './launch-handoff.js'
import { buildLaunch } from './instant.js'
import { ROBINHOOD_CHAIN, rpcUrl, type LaunchConfig } from './network.js'

const ERC20_BALANCE_ABI = [{
  type: 'function', name: 'balanceOf', stateMutability: 'view', inputs: [{ name: 'owner', type: 'address' }], outputs: [{ type: 'uint256' }],
}] as const

export type LaunchExecutionResult = {
  status: 'simulated' | 'confirmed'
  token: Address
  poolId: `0x${string}`
  gasEstimate: bigint
  hash?: `0x${string}`
  receipt?: TransactionReceipt
  handoff?: import('./handoff.js').VerifiedLaunchHandoff
  built: AtomicInstantLaunch | Awaited<ReturnType<typeof buildLaunch>>
  recipientBalance?: bigint
}

export async function executeAtomicLaunch(params: {
  client: PublicClient
  account: LocalAccount
  config: LaunchConfig
  confirmLive: boolean
}): Promise<LaunchExecutionResult> {
  const built = await buildAtomicInstantLaunch(params.client, params.account.address, params.config)
  const existing = await params.client.getBytecode({ address: built.token })
  if (existing && existing !== '0x') throw new Error(`Predicted token already has bytecode: ${built.token}`)
  const gasEstimate = await params.client.estimateGas({ account: params.account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
  await params.client.call({ account: params.account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
  if (!params.confirmLive) return { status: 'simulated', token: built.token, poolId: built.poolId, gasEstimate, built }

  const wallet = createWalletClient({ account: params.account, chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
  const hash = await wallet.sendTransaction({ account: params.account, to: built.tx.to, data: built.tx.data, value: built.tx.value, chain: ROBINHOOD_CHAIN })
  const receipt = await params.client.waitForTransactionReceipt({ hash })
  if (receipt.status !== 'success') throw new Error(`Atomic launch transaction failed: ${hash}`)
  const tokenCode = await params.client.getBytecode({ address: built.token })
  if (!tokenCode || tokenCode === '0x') throw new Error(`Expected token bytecode was not deployed: ${built.token}`)
  const recipientBalance = await params.client.readContract({ address: built.token, abi: ERC20_BALANCE_ABI, functionName: 'balanceOf', args: [built.atomicBuy.recipient] })
  if (recipientBalance < built.atomicBuy.amountOutMinimum) throw new Error('Atomic buy recipient received less than configured minimum')
  const handoff = handoffFromAtomicLaunch({
    token: built.token,
    poolId: built.poolId,
    poolKey: built.poolKey,
    launchHash: hash,
    launchBlock: receipt.blockNumber,
    creator: params.account.address,
    amountInWei: built.atomicBuy.amountIn,
  })
  return { status: 'confirmed', token: built.token, poolId: built.poolId, gasEstimate, hash, receipt, handoff, built, recipientBalance }
}

export async function executeDirectLaunch(params: {
  client: PublicClient
  account: LocalAccount
  config: LaunchConfig
  confirmLive: boolean
}): Promise<LaunchExecutionResult> {
  const built = await buildLaunch(params.client, params.account.address, params.config)
  const existing = await params.client.getBytecode({ address: built.token })
  if (existing && existing !== '0x') throw new Error(`Predicted token already has bytecode: ${built.token}`)
  const gasEstimate = await params.client.estimateGas({ account: params.account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
  await params.client.call({ account: params.account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
  if (!params.confirmLive) return { status: 'simulated', token: built.token, poolId: built.poolId, gasEstimate, built }

  const wallet = createWalletClient({ account: params.account, chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
  const hash = await wallet.sendTransaction({ account: params.account, to: built.tx.to, data: built.tx.data, value: built.tx.value, chain: ROBINHOOD_CHAIN })
  const receipt = await params.client.waitForTransactionReceipt({ hash })
  if (receipt.status !== 'success') throw new Error(`Launch transaction failed: ${hash}`)
  let handoff: import('./handoff.js').VerifiedLaunchHandoff | undefined
  if (params.config.coordinator?.enabled === true) {
    if (params.config.coordinator.creatorBuy.mode !== 'postLaunch' || params.config.coordinator.creatorBuy.amountWei === undefined) {
      throw new Error('Direct coordinated launch requires a postLaunch creator buy')
    }
    handoff = handoffFromDirectLaunch({
      token: built.token,
      poolId: built.poolId,
      poolKey: built.poolKey,
      launchHash: hash,
      launchBlock: receipt.blockNumber,
      creator: params.account.address,
      creatorBuy: { mode: 'postLaunch', amountInWei: BigInt(params.config.coordinator.creatorBuy.amountWei) },
    })
  }
  return { status: 'confirmed', token: built.token, poolId: built.poolId, gasEstimate, hash, receipt, built, ...(handoff === undefined ? {} : { handoff }) }
}
