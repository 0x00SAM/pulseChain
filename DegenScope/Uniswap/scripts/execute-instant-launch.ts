import { parseArgs } from 'node:util'
import { createWalletClient, http } from 'viem'
import { publicClient, ROBINHOOD_CHAIN, signerAccount } from '../src/network.js'
import { handoffFromDirectLaunch } from '../src/launch-handoff.js'
import { readLaunchConfig, writeHandoff, writeJson } from '../src/io.js'
import { buildLaunch } from '../src/instant.js'

const { values } = parseArgs({ options: { config: { type: 'string' }, 'confirm-live': { type: 'boolean' }, out: { type: 'string' }, 'handoff-out': { type: 'string' } } })
if (!values.config || values['confirm-live'] !== true) throw new Error('Refusing broadcast: pass --confirm-live and --config')
const client = publicClient()
const account = signerAccount()
const config = await readLaunchConfig(values.config)
const built = await buildLaunch(client, account.address, config)
const existing = await client.getBytecode({ address: built.token })
if (existing && existing !== '0x') throw new Error(`Predicted token already has bytecode: ${built.token}`)
await client.estimateGas({ account: account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
await client.call({ account: account.address, to: built.tx.to, data: built.tx.data, value: built.tx.value })
const wallet = createWalletClient({ account, chain: ROBINHOOD_CHAIN, transport: http(process.env.ROBINHOOD_RPC_HTTP) })
const hash = await wallet.sendTransaction({ account, to: built.tx.to, data: built.tx.data, value: built.tx.value, chain: ROBINHOOD_CHAIN })
const receipt = await client.waitForTransactionReceipt({ hash })
const out = values.out ?? `research/launches/${built.token.toLowerCase()}.json`
let handoffOut: string | undefined
if (config.coordinator?.enabled === true && config.coordinator.creatorBuy.mode === 'postLaunch') {
  if (config.coordinator.creatorBuy.amountWei === undefined) throw new Error('Post-launch creator amount is required')
  const handoff = handoffFromDirectLaunch({
    token: built.token,
    poolId: built.poolId,
    poolKey: built.poolKey,
    launchHash: hash,
    launchBlock: receipt.blockNumber,
    creator: account.address,
    creatorBuy: { mode: 'postLaunch', amountInWei: BigInt(config.coordinator.creatorBuy.amountWei) },
  })
  handoffOut = values['handoff-out'] ?? config.coordinator.handoffOut ?? `research/launches/${built.token.toLowerCase()}-handoff.json`
  await writeHandoff(handoffOut, handoff)
}
await writeJson(out, { hash, receipt, token: built.token, poolId: built.poolId, config, handoffOut })
console.log(JSON.stringify({ hash, status: receipt.status, blockNumber: receipt.blockNumber.toString(), token: built.token, handoffOut, out }, null, 2))
