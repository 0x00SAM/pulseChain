import { parseArgs } from 'node:util'
import { createWalletClient, getAddress, http, type Address } from 'viem'
import { publicClient, ROBINHOOD_CHAIN, signerAccount, deployerAddress } from '../src/network.js'
import { getInstantLaunchPoolKey, PERMIT2_ABI, V4_QUOTER_ABI } from '../src/sdk.js'
import { buildExactTokenSell, PERMIT2, UNIVERSAL_ROUTER } from '../src/router.js'
import { writeJson } from '../src/io.js'

const TOKEN_ABI = [
  { type: 'function', name: 'balanceOf', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ name: '', type: 'uint256' }] },
  { type: 'function', name: 'allowance', stateMutability: 'view', inputs: [{ name: 'owner', type: 'address' }, { name: 'spender', type: 'address' }], outputs: [{ name: '', type: 'uint256' }] },
  { type: 'function', name: 'approve', stateMutability: 'nonpayable', inputs: [{ name: 'spender', type: 'address' }, { name: 'amount', type: 'uint256' }], outputs: [{ name: '', type: 'bool' }] },
] as const

const { values } = parseArgs({ options: {
  token: { type: 'string' },
  'slippage-bps': { type: 'string' },
  deadline: { type: 'string' },
  'confirm-live': { type: 'boolean' },
  out: { type: 'string' },
} })
if (!values.token) throw new Error('Usage: npm run sell -- --token ADDRESS [--slippage-bps 1000] [--confirm-live]')

const token = getAddress(values.token)
const account = deployerAddress()
const client = publicClient()
const wallet = values['confirm-live'] === true
  ? createWalletClient({ account: signerAccount(), chain: ROBINHOOD_CHAIN, transport: http(process.env.ROBINHOOD_RPC_HTTP ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1) })
  : undefined
if (wallet && wallet.account.address.toLowerCase() !== account.toLowerCase()) throw new Error('DEPLOYER_ADDRESS does not match signer')

const poolKey = getInstantLaunchPoolKey(token)
const balance = await client.readContract({ address: token, abi: TOKEN_ABI, functionName: 'balanceOf', args: [account] })
if (balance === 0n) throw new Error('Token balance is zero')
const quoteResult = await client.readContract({
  address: getAddress('0x8Dc178eFB8111BB0973Dd9d722ebeFF267c98F94'),
  abi: V4_QUOTER_ABI,
  functionName: 'quoteExactInputSingle',
  args: [{ poolKey, zeroForOne: false, exactAmount: balance, hookData: '0x' }],
}) as readonly [bigint, bigint]
const [amountOut, gasEstimate] = quoteResult
const slippageBps = BigInt(values['slippage-bps'] ?? '1000')
if (slippageBps < 0n || slippageBps >= 10_000n) throw new Error('slippage-bps must be between 0 and 9999')
const amountOutMinimum = amountOut * (10_000n - slippageBps) / 10_000n
const deadline = BigInt(values.deadline ?? Math.floor(Date.now() / 1000) + 600)
const tx = buildExactTokenSell({ poolKey, exactAmountIn: balance, amountOutMinimum, recipient: account, deadline })

const permit2Allowance = await client.readContract({
  address: token,
  abi: TOKEN_ABI,
  functionName: 'allowance',
  args: [account, PERMIT2],
})
const permit2Approval = await client.readContract({
  address: PERMIT2,
  abi: PERMIT2_ABI,
  functionName: 'allowance',
  args: [account, token, UNIVERSAL_ROUTER],
}) as readonly [bigint, number, number]
const now = BigInt(Math.floor(Date.now() / 1000))
const needsTokenApproval = permit2Allowance < balance
const needsPermit2Approval = permit2Approval[0] < balance || BigInt(permit2Approval[1]) <= now
if (needsTokenApproval && wallet) {
  const approval = await wallet.writeContract({ account: wallet.account, address: token, abi: TOKEN_ABI, functionName: 'approve', args: [PERMIT2, balance] })
  await client.waitForTransactionReceipt({ hash: approval })
}
if (needsPermit2Approval && wallet) {
  const expiration = now + 3_600n
  const approval = await wallet.writeContract({ account: wallet.account, address: PERMIT2, abi: PERMIT2_ABI, functionName: 'approve', args: [token, UNIVERSAL_ROUTER, balance, Number(expiration)] })
  await client.waitForTransactionReceipt({ hash: approval })
}

const nativeBalance = await client.getBalance({ address: account })
const gas = await client.estimateGas({ account, to: tx.to, data: tx.data, value: tx.value })
if (nativeBalance <= tx.value) throw new Error('Insufficient native balance for sell gas')
await client.call({ account, to: tx.to, data: tx.data, value: tx.value })
if (!wallet) {
  console.log(JSON.stringify({ simulated: true, account, token, balance: balance.toString(), quoteNativeOut: amountOut.toString(), amountOutMinimum: amountOutMinimum.toString(), gasEstimate: gasEstimate.toString(), gas: gas.toString(), needsTokenApproval, needsPermit2Approval, ...tx, value: tx.value.toString() }, (_key, value) => typeof value === 'bigint' ? value.toString() : value, 2))
} else {
  const hash = await wallet.sendTransaction({ account: wallet.account, to: tx.to, data: tx.data, value: tx.value, chain: ROBINHOOD_CHAIN })
  const receipt = await client.waitForTransactionReceipt({ hash })
  const out = values.out ?? `research/launches/${token.toLowerCase()}-sell-${hash}.json`
  await writeJson(out, { hash, receipt, tx, token, account, balance, amountOut, amountOutMinimum, gasEstimate, gas, slippageBps })
  console.log(JSON.stringify({ hash, status: receipt.status, token, sold: balance.toString(), quotedNativeOut: amountOut.toString(), out }, null, 2))
}
