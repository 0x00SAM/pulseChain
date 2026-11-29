import { parseArgs } from 'node:util'
import { createWalletClient, getAddress, http } from 'viem'
import { BENEFICIARY_VAULT_ABI } from '../src/sdk.js'
import { beneficiaryAmounts, beneficiaryClaimData } from '../src/instant.js'
import { ROBINHOOD_CHAIN, deployerAddress, publicClient, signerAccount } from '../src/network.js'
import { writeJson } from '../src/io.js'

const VAULT = getAddress('0x587D2fDDDF14F6f84022b51e8c3a473eB88C4544')
const { values } = parseArgs({ options: { 'token-id': { type: 'string' }, 'min-native': { type: 'string' }, 'min-token': { type: 'string' }, 'confirm-live': { type: 'boolean' }, out: { type: 'string' } } })
if (!values['token-id'] || !values['min-native'] || !values['min-token']) throw new Error('Usage: npm run claim:fees -- --token-id ID --min-native RAW --min-token RAW [--confirm-live]')
const client = publicClient()
const account = deployerAddress()
const tokenId = BigInt(values['token-id'])
const owner = await client.readContract({ address: VAULT, abi: BENEFICIARY_VAULT_ABI, functionName: 'ownerOf', args: [tokenId] })
if (owner.toLowerCase() !== account.toLowerCase()) throw new Error(`Signer is not the current fee-beneficiary NFT owner: ${owner}`)
const amounts = await beneficiaryAmounts(client, tokenId)
const data = beneficiaryClaimData(tokenId, BigInt(values['min-native']), BigInt(values['min-token']))
await client.estimateGas({ account, to: VAULT, data })
await client.call({ account, to: VAULT, data })
if (values['confirm-live'] !== true) {
  console.log(JSON.stringify({ simulated: true, vault: VAULT, tokenId: tokenId.toString(), availableNative: amounts[0].toString(), availableToken: amounts[1].toString() }, null, 2))
} else {
  const signer = signerAccount()
  const wallet = createWalletClient({ account: signer, chain: ROBINHOOD_CHAIN, transport: http(process.env.ROBINHOOD_RPC_HTTP ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1) })
  const hash = await wallet.sendTransaction({ account: signer, to: VAULT, data, chain: ROBINHOOD_CHAIN })
  const receipt = await client.waitForTransactionReceipt({ hash })
  const out = values.out ?? `research/launches/fee-claim-${tokenId}.json`
  await writeJson(out, { hash, receipt, tokenId, amounts, account })
  console.log(JSON.stringify({ hash, status: receipt.status, out }, null, 2))
}
