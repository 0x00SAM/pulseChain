import { parseArgs } from 'node:util'
import { getAddress } from 'viem'
import { publicClient, deployerAddress, assertRobinhood } from '../src/network.js'
import { predictToken } from '../src/instant.js'

const { values } = parseArgs({ options: { name: { type: 'string' }, symbol: { type: 'string' }, wallet: { type: 'string' } } })
if (!values.name || !values.symbol) throw new Error('Usage: npm run predict -- --name NAME --symbol SYMBOL [--wallet ADDRESS]')
const client = publicClient()
await assertRobinhood(client)
const wallet = getAddress((values.wallet as string | undefined) ?? deployerAddress())
console.log(JSON.stringify({ wallet, name: values.name, symbol: values.symbol, token: await predictToken(client, wallet, values.name, values.symbol) }, null, 2))
