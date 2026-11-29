import { parseArgs } from 'node:util'
import { createWalletClient, getAddress, http } from 'viem'
import { ROBINHOOD_CHAIN, deployerAddress, publicClient, signerAccount } from '../src/network.js'
import { getInstantLaunchPoolKey } from '../src/sdk.js'
import { buildExactEthBuy } from '../src/router.js'
import { writeJson } from '../src/io.js'

const { values } = parseArgs({ options: { token: { type: 'string' }, eth: { type: 'string' }, 'min-out': { type: 'string' }, deadline: { type: 'string' }, 'confirm-live': { type: 'boolean' }, out: { type: 'string' } } })
if (!values.token || !values.eth || !values['min-out'] || !values.deadline) throw new Error('Usage: npm run buy -- --token ADDRESS --eth WEI --min-out RAW_TOKEN --deadline UNIX_SECONDS [--confirm-live]')
const client = publicClient()
const account = deployerAddress()
const tx = buildExactEthBuy({ poolKey: getInstantLaunchPoolKey(getAddress(values.token)), exactAmountIn: BigInt(values.eth), amountOutMinimum: BigInt(values['min-out']), recipient: account, deadline: BigInt(values.deadline) })
const balance = await client.getBalance({ address: account })
if (balance <= tx.value) throw new Error(`Insufficient ETH for buy plus gas: balance=${balance.toString()} wei, input=${tx.value.toString()} wei`)
await client.estimateGas({ account, to: tx.to, data: tx.data, value: tx.value })
await client.call({ account, to: tx.to, data: tx.data, value: tx.value })
if (values['confirm-live'] !== true) {
  console.log(JSON.stringify({ simulated: true, account, ...tx, value: tx.value.toString() }, (_key, value) => typeof value === 'bigint' ? value.toString() : value, 2))
} else {
  const signer = signerAccount()
  if (signer.address.toLowerCase() !== account.toLowerCase()) throw new Error('DEPLOYER_ADDRESS does not match signer')
  const wallet = createWalletClient({ account: signer, chain: ROBINHOOD_CHAIN, transport: http(process.env.ROBINHOOD_RPC_HTTP ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1) })
  const hash = await wallet.sendTransaction({ account: signer, to: tx.to, data: tx.data, value: tx.value, chain: ROBINHOOD_CHAIN })
  const receipt = await client.waitForTransactionReceipt({ hash })
  const out = values.out ?? `research/launches/${values.token.toLowerCase()}-buy-${hash}.json`
  await writeJson(out, { hash, receipt, tx, token: getAddress(values.token), account })
  console.log(JSON.stringify({ hash, status: receipt.status, out }, null, 2))
}
