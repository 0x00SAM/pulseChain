import { parseArgs } from 'node:util'

import { runCoordinator } from '../src/coordinator.js'
import { assertManualCoordinatorArgs } from '../src/coordinator-cli.js'
import { readCoordinatorConfig, readHandoff, writeJson } from '../src/io.js'
import { publicClient } from '../src/network.js'

const { values } = parseArgs({
  options: {
    handoff: { type: 'string' },
    config: { type: 'string' },
    'confirm-live': { type: 'boolean' },
    out: { type: 'string' },
  },
})
if (!values.handoff || !values.config) throw new Error('Manual coordinator requires --handoff and --config')
assertManualCoordinatorArgs({ handoff: values.handoff, config: values.config, ...(values['confirm-live'] === undefined ? {} : { confirmLive: values['confirm-live'] }) })
const handoff = await readHandoff(values.handoff)
const config = await readCoordinatorConfig(values.config)
const result = await runCoordinator({ client: publicClient(), handoff, config, confirmLive: values['confirm-live'] === true })
const out = values.out ?? `research/launches/coordinator-${handoff.launchTransaction.slice(2, 10)}.json`
await writeJson(out, { handoff, config, result })
console.log(JSON.stringify({ out, status: result.status, creatorGateCompleted: result.creatorGateCompleted, totalInputWei: result.totalInputWei, buyers: result.buyers }, null, 2))
