import { parseArgs } from 'node:util'

import { executeAtomicLaunch, executeDirectLaunch } from '../src/launch-execution.js'
import { runCoordinator } from '../src/coordinator.js'
import { assertAutomaticCoordinatorArgs } from '../src/coordinator-cli.js'
import { readLaunchConfig, writeJson, writeHandoff } from '../src/io.js'
import { publicClient, signerAccount } from '../src/network.js'
import { signerAccountForAlias } from '../src/signers.js'

const { values } = parseArgs({
  options: {
    config: { type: 'string' },
    'confirm-live': { type: 'boolean' },
    out: { type: 'string' },
    'handoff-out': { type: 'string' },
  },
})
if (!values.config) throw new Error('Automatic coordinator requires --config')
assertAutomaticCoordinatorArgs({ config: values.config, ...(values['confirm-live'] === undefined ? {} : { confirmLive: values['confirm-live'] }) })
const config = await readLaunchConfig(values.config)
const account = config.coordinator?.enabled === true ? signerAccountForAlias('creator') : signerAccount()
const client = publicClient()
const launch = config.atomicBuy?.enabled === true
  ? await executeAtomicLaunch({ client, account, config, confirmLive: values['confirm-live'] === true })
  : await executeDirectLaunch({ client, account, config, confirmLive: values['confirm-live'] === true })

let coordinator: unknown = { status: 'disabled' }
let handoffOut: string | undefined
if (config.coordinator?.enabled === true && launch.handoff !== undefined) {
  handoffOut = values['handoff-out'] ?? config.coordinator.handoffOut ?? `research/launches/${launch.token.toLowerCase()}-handoff.json`
  await writeHandoff(handoffOut, launch.handoff)
  coordinator = await runCoordinator({ client, handoff: launch.handoff, config: config.coordinator, confirmLive: values['confirm-live'] === true })
} else if (config.coordinator?.enabled === true) {
  coordinator = { status: 'deferred', reason: 'Dry-run launch has no confirmed handoff; use execute:coordinator with a verified handoff for replay' }
}

const out = values.out ?? `research/launches/coordinated-${launch.token.toLowerCase()}.json`
await writeJson(out, { launch, handoffOut, coordinator, config })
console.log(JSON.stringify({ out, token: launch.token, launchStatus: launch.status, coordinator, handoffOut }, null, 2))
