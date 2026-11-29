import { parseArgs } from 'node:util'
import { getAddress } from 'viem'

import { buildAtomicInstantLaunch } from '../src/atomic.js'
import { deployerAddress, publicClient } from '../src/network.js'
import { readLaunchConfig } from '../src/io.js'

const { values } = parseArgs({ options: { config: { type: 'string' } } })
if (!values.config) throw new Error('Usage: npm run simulate:atomic-launch -- --config config/instant-atomic-launch.json')
const client = publicClient()
const config = await readLaunchConfig(values.config)
const account = deployerAddress()
const built = await buildAtomicInstantLaunch(client, account, config)
const existing = await client.getBytecode({ address: built.token })
if (existing && existing !== '0x') throw new Error(`Predicted token already has bytecode: ${built.token}`)
const gas = await client.estimateGas({ account, to: built.tx.to, data: built.tx.data, value: built.tx.value })
await client.call({ account: getAddress(account), to: built.tx.to, data: built.tx.data, value: built.tx.value })
console.log(JSON.stringify({
  chainId: await client.getChainId(),
  account,
  token: built.token,
  poolId: built.poolId,
  gas: gas.toString(),
  expectedAmountOut: built.atomicBuy.expectedAmountOut.toString(),
  amountOutMinimum: built.atomicBuy.amountOutMinimum.toString(),
  simulated: true,
}, null, 2))
