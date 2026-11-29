import { parseArgs } from 'node:util'
import { createWalletClient, http } from 'viem'

import { runCoordinator } from '../src/coordinator.js'
import { assertAutomaticCoordinatorArgs } from '../src/coordinator-cli.js'
import { executePonsLaunch, prepareBuyerWallets } from '../src/launch-execution.js'
import { readJson, readLaunchConfig, writeHandoff, writeJson } from '../src/io.js'
import { publicClient, ROBINHOOD_CHAIN, rpcUrl } from '../src/network.js'
import { signerAccountForAlias } from '../src/signers.js'

const { values } = parseArgs({
  options: {
    config: { type: 'string' },
    'confirm-live': { type: 'boolean' },
    out: { type: 'string' },
    'handoff-out': { type: 'string' },
    'coordinator-out': { type: 'string' },
  },
})
if (!values.config) throw new Error('Pons automatic launch requires --config')
assertAutomaticCoordinatorArgs({
  config: values.config,
  ...(values['confirm-live'] === undefined ? {} : { confirmLive: values['confirm-live'] }),
})

const config = await readLaunchConfig(values.config)
const client = publicClient()
const creator = signerAccountForAlias('creator')
const creatorWallet = createWalletClient({
  account: creator,
  chain: ROBINHOOD_CHAIN,
  transport: http(rpcUrl()),
})
const prepared = await prepareBuyerWallets({
  client,
  config: config.coordinator,
  creatorSigner: creator.address,
})
const saltTag = config.salt.slice(2, 10).toLowerCase()
const launchOut = values.out ?? `research/launches/pons-v2-launch-${saltTag}.json`
const launch = await executePonsLaunch({
  client,
  account: creator,
  wallet: creatorWallet,
  config,
  buyers: prepared.buyers,
  confirmLive: values['confirm-live'] === true,
  attemptPath: launchOut,
})

let handoffOut: string | undefined
let coordinator: unknown = { status: 'deferred', reason: 'Dry-run launch has no confirmed handoff' }
if (launch.handoff && launch.headFeed) {
  try {
    handoffOut = values['handoff-out']
      ?? config.coordinator.handoffOut
      ?? `research/launches/pons-v2-${launch.token?.toLowerCase()}-handoff.json`
    await writeHandoff(handoffOut, launch.handoff)
    const coordinatorOut = values['coordinator-out']
      ?? `research/launches/pons-v2-coordinator-${launch.hash?.slice(2, 10)}.json`
    coordinator = await runCoordinator({
      client,
      handoff: launch.handoff,
      config: config.coordinator,
      buyers: prepared.buyers,
      preencodedBuyers: launch.preparedBuyers,
      walletClients: prepared.walletClients,
      confirmLive: values['confirm-live'] === true,
      headFeed: launch.headFeed,
      outPath: coordinatorOut,
    })
  } finally {
    launch.headFeed.stop()
  }
}

const launchArtifact = await readJson(launchOut)
await writeJson(launchOut, {
  ...(typeof launchArtifact === 'object' && launchArtifact !== null ? launchArtifact : {}),
  status: launch.status,
  handoffOut,
  coordinator,
})
console.log(JSON.stringify({
  launchOut,
  handoffOut,
  token: launch.token,
  curve: launch.curve,
  launchStatus: launch.status,
  coordinator,
}, null, 2))
