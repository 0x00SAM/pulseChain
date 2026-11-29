import { getAddress } from 'viem'
import sdk from '../src/sdk.js'
import { assertContract, assertRobinhood, publicClient } from '../src/network.js'
import { validateStrategy } from '../src/instant.js'

const client = publicClient()
await assertRobinhood(client)
const launcher = sdk.getLauncherAddresses(4663)
const instantOn = sdk.getInstantLaunchAddresses(4663, { creatorFeesEnabled: true })
const instantOff = sdk.getInstantLaunchAddresses(4663, { creatorFeesEnabled: false })
if (!launcher || !instantOn || !instantOff) throw new Error('SDK registry is incomplete for Robinhood')
const addresses = {
  chainId: await client.getChainId(),
  blockNumber: await client.getBlockNumber(),
  launcher,
  instantFeesOn: instantOn,
  instantFeesOff: instantOff,
  v4: {
    poolManager: getAddress('0x8366a39CC670B4001A1121B8F6A443A643e40951'),
    positionManager: getAddress('0x58daec3116aae6D93017bAAea7749052E8a04fA7'),
  },
}
for (const [label, address] of Object.entries(launcher)) {
  if (typeof address === 'string' && address.startsWith('0x')) await assertContract(client, address as `0x${string}`, label)
}
await validateStrategy(client, instantOn.strategy, instantOn.liquidityLauncher)
await validateStrategy(client, instantOff.strategy, instantOff.liquidityLauncher)
console.log(JSON.stringify(addresses, (_key, value) => typeof value === 'bigint' ? value.toString() : value, 2))
