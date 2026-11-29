import { parseArgs } from 'node:util'
import { createWalletClient, http, getAddress, type Address } from 'viem'

import { buildAtomicInstantLaunch } from '../src/atomic.js'
import { handoffFromAtomicLaunch } from '../src/launch-handoff.js'
import { deployerAddress, publicClient, ROBINHOOD_CHAIN, rpcUrl, signerAccount } from '../src/network.js'
import { readLaunchConfig, writeHandoff, writeJson } from '../src/io.js'

const ERC20_BALANCE_ABI = [{
  type: 'function', name: 'balanceOf', stateMutability: 'view', inputs: [{ name: 'owner', type: 'address' }], outputs: [{ type: 'uint256' }],
}] as const

const { values } = parseArgs({ options: { config: { type: 'string' }, 'confirm-live': { type: 'boolean' }, out: { type: 'string' }, 'handoff-out': { type: 'string' } } })
if (!values.config || values['confirm-live'] !== true) throw new Error('Refusing broadcast: pass --confirm-live and --config')
const client = publicClient()
const account = signerAccount()
const configuredAddress = deployerAddress()
if (getAddress(configuredAddress) !== getAddress(account.address)) throw new Error('DEPLOYER_ADDRESS does not match the signing key')
const config = await readLaunchConfig(values.config)
const built = await buildAtomicInstantLaunch(client, account.address, config)
const existing = await client.getBytecode({ address: built.token })
if (existing && existing !== '0x') throw new Error(`Predicted token already has bytecode: ${built.token}`)
const beforeRecipientBalance = 0n
await client.estimateGas({ account: account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
await client.call({ account: account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
const wallet = createWalletClient({ account, chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
const hash = await wallet.sendTransaction({ account, to: built.tx.to, data: built.tx.data, value: built.tx.value, chain: ROBINHOOD_CHAIN })
const receipt = await client.waitForTransactionReceipt({ hash })
if (receipt.status !== 'success') throw new Error(`Atomic launch transaction failed: ${hash}`)
const tokenCode = await client.getBytecode({ address: built.token })
if (!tokenCode || tokenCode === '0x') throw new Error(`Expected token bytecode was not deployed: ${built.token}`)
const recipientBalance = await client.readContract({ address: built.token, abi: ERC20_BALANCE_ABI, functionName: 'balanceOf', args: [built.atomicBuy.recipient] })
const recipientDelta = recipientBalance - beforeRecipientBalance
if (recipientDelta < built.atomicBuy.amountOutMinimum) throw new Error('Atomic buy recipient received less than the configured minimum')
const handoff = handoffFromAtomicLaunch({
  token: built.token,
  poolId: built.poolId,
  poolKey: built.poolKey,
  launchHash: hash,
  launchBlock: receipt.blockNumber,
  creator: account.address,
  amountInWei: built.atomicBuy.amountIn,
})
const out = values.out ?? `research/launches/${built.token.toLowerCase()}-atomic.json`
const handoffOut = values['handoff-out'] ?? config.coordinator?.handoffOut ?? `research/launches/${built.token.toLowerCase()}-handoff.json`
await writeHandoff(handoffOut, handoff)
await writeJson(out, { hash, receipt, token: built.token, poolId: built.poolId, config, atomicBuy: built.atomicBuy, recipientBalance, handoffOut })
console.log(JSON.stringify({
  hash,
  status: receipt.status,
  blockNumber: receipt.blockNumber.toString(),
  token: built.token as Address,
  recipient: built.atomicBuy.recipient,
  recipientBalance: recipientBalance.toString(),
  recipientDelta: recipientDelta.toString(),
  handoffOut,
  out,
}, null, 2))
