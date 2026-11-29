import { parseArgs } from 'node:util'
import { getAddress } from 'viem'

import { runCoordinator } from '../src/coordinator.js'
import { assertManualCoordinatorArgs } from '../src/coordinator-cli.js'
import { prepareBuyerWallets } from '../src/launch-execution.js'
import { readCoordinatorConfig, readHandoff } from '../src/io.js'
import { publicClient } from '../src/network.js'

const { values } = parseArgs({
  options: {
    handoff: { type: 'string' },
    config: { type: 'string' },
    'confirm-live': { type: 'boolean' },
    out: { type: 'string' },
  },
})
if (!values.handoff || !values.config) {
  throw new Error('Pons recovery requires --handoff and --config')
}
assertManualCoordinatorArgs({
  handoff: values.handoff,
  config: values.config,
  ...(values['confirm-live'] === undefined ? {} : { confirmLive: values['confirm-live'] }),
})

const handoff = await readHandoff(values.handoff)
const config = await readCoordinatorConfig(values.config)
const client = publicClient()
const prepared = await prepareBuyerWallets({
  client,
  config,
  creatorSigner: getAddress(handoff.launchSender),
})
const outPath = values.out
  ?? `research/launches/pons-v2-coordinator-${handoff.launchTransaction.slice(2, 10)}.json`
const result = await runCoordinator({
  client,
  handoff,
  config,
  buyers: prepared.buyers,
  walletClients: prepared.walletClients,
  confirmLive: values['confirm-live'] === true,
  outPath,
})
console.log(JSON.stringify({
  out: outPath,
  status: result.status,
  dispatchMode: result.dispatchMode,
  taxReleaseHead: result.taxReleaseHead,
  taxSource: result.taxSource,
  totalInputWei: result.totalInputWei,
  buyers: result.buyers,
  error: result.error,
}, null, 2))
