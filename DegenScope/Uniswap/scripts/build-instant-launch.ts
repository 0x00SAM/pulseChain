import { parseArgs } from 'node:util'
import { deployerAddress, publicClient } from '../src/network.js'
import { readLaunchConfig, writeJson } from '../src/io.js'
import { buildLaunch } from '../src/instant.js'

const { values } = parseArgs({ options: { config: { type: 'string' }, out: { type: 'string' } } })
if (!values.config) throw new Error('Usage: npm run build:launch -- --config config/launch.json [--out research/unsigned-launch.json]')
const config = await readLaunchConfig(values.config)
const built = await buildLaunch(publicClient(), deployerAddress(), config)
const out = values.out ?? 'research/unsigned-launch.json'
await writeJson(out, { config, ...built, tx: { ...built.tx, value: built.tx.value.toString() } })
console.log(JSON.stringify({ out, token: built.token, poolId: built.poolId, to: built.tx.to, value: built.tx.value.toString() }, null, 2))
