import { parseArgs } from 'node:util'
import { decodeAbiParameters, decodeFunctionData, getAddress, type Address } from 'viem'
import sdk from '../src/sdk.js'
import { publicClient } from '../src/network.js'
import { writeJson } from '../src/io.js'

const CASES: Record<string, { token: Address; creation: `0x${string}`; launch: `0x${string}`; buy: `0x${string}` }> = {
  radar: { token: getAddress('0x48D2DF8824836b657b996c3f7C24015A0475347F'), creation: '0x1abeec34f8c19910d7a1e50bc62425735337b756e1b30a28ee1f234416092cc6', launch: '0x27dad6ac40dcc96a6178519a292f1c048df49a3581ee410d718b719c7172996b', buy: '0x05cb5a10df10c681918eb9d50006267ec54cff30f38e69ea34ed424ae967932d' },
  leak: { token: getAddress('0xa85Bd69EA5492e42bb912A82B4fEED6fe10D5e12'), creation: '0x9e44aa6882ecccbe2cdb10dc77db3e08f9a1f78db9adea8301919c7afcb4dd70', launch: '0x9e44aa6882ecccbe2cdb10dc77db3e08f9a1f78db9adea8301919c7afcb4dd70', buy: '0x533d76fd20cdf6e31551b7a65b307efe2ee3346c6c759846e77c77410487a21' },
}
const { values } = parseArgs({ options: { case: { type: 'string' }, out: { type: 'string' } } })
const selected = CASES[values.case ?? 'radar']
if (!selected) throw new Error('Case must be radar or leak')
const client = publicClient()
const creation = await client.getTransaction({ hash: selected.creation })
const launch = await client.getTransaction({ hash: selected.launch })
const receipt = await client.getTransactionReceipt({ hash: selected.launch })
const decodeInner = (data: `0x${string}`) => decodeFunctionData({ abi: sdk.LIQUIDITY_LAUNCHER_ABI, data })
const creationDecoded = decodeInner(creation.input)
const decoded = decodeInner(launch.input)
const inner = decoded.functionName === 'multicall' ? decoded.args[0].map((data) => decodeInner(data)) : [decoded]
const createCall = (creationDecoded.functionName === 'createToken' ? creationDecoded : undefined) ?? inner.find((call) => call.functionName === 'createToken')
const distributionCall = inner.find((call) => call.functionName === 'distributeToken')
const metadata = createCall && createCall.functionName === 'createToken' ? decodeAbiParameters([{ type: 'tuple', components: [{ name: 'description', type: 'string' }, { name: 'website', type: 'string' }, { name: 'image', type: 'string' }, { name: 'extraData', type: 'bytes' }] }], createCall.args[6])[0] : undefined
const config = distributionCall && distributionCall.functionName === 'distributeToken' ? decodeAbiParameters([{ type: 'tuple', components: [{ name: 'feeBeneficiary', type: 'address' }] }], distributionCall.args[1].configData)[0] : undefined
const result = { case: values.case ?? 'radar', token: selected.token, creation: { hash: selected.creation, from: creation.from, blockNumber: creation.blockNumber?.toString(), method: creationDecoded.functionName, args: creationDecoded.args }, launch: { hash: selected.launch, from: launch.from, to: launch.to, value: launch.value.toString(), blockNumber: launch.blockNumber?.toString(), method: decoded.functionName, inner }, decoded: { metadata, instantLaunchConfig: config }, buy: { hash: selected.buy }, receipt: { status: receipt.status, gasUsed: receipt.gasUsed.toString(), logs: receipt.logs.length }, evidence: ['Official SDK Instant Launch transaction assembler', 'Robinhood RPC transaction and receipt'] }
await writeJson(values.out ?? `research/launches/${selected.token.toLowerCase()}-case.json`, result)
console.log(JSON.stringify({ case: result.case, token: result.token, method: result.launch.method, blockNumber: result.launch.blockNumber, logs: result.receipt.logs }, null, 2))
