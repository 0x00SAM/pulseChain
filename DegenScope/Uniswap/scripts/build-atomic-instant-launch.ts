import { parseArgs } from 'node:util'

import { buildAtomicInstantLaunch } from '../src/atomic.js'
import { deployerAddress, publicClient } from '../src/network.js'
import { readLaunchConfig, writeJson } from '../src/io.js'

const { values } = parseArgs({ options: { config: { type: 'string' }, out: { type: 'string' } } })
if (!values.config) throw new Error('Usage: npm run build:atomic-launch -- --config config/instant-atomic-launch.json')
const config = await readLaunchConfig(values.config)
const built = await buildAtomicInstantLaunch(publicClient(), deployerAddress(), config)
const out = values.out ?? 'research/unsigned-atomic-launch.json'
await writeJson(out, { config, ...built })
console.log(JSON.stringify({
  out,
  token: built.token,
  poolId: built.poolId,
  to: built.tx.to,
  value: built.tx.value.toString(),
  expectedAmountOut: built.atomicBuy.expectedAmountOut.toString(),
  amountOutMinimum: built.atomicBuy.amountOutMinimum.toString(),
}, null, 2))
