import { parseArgs } from 'node:util'

import { assertPonsRuntime } from '../src/preflight.js'
import { factoryAbi } from '../src/pons-abi.js'
import { launchConfigId, NATIVE_PAIR_TOKEN, PONS_V2_FACTORY, publicClient } from '../src/network.js'
import { readLaunchConfig } from '../src/io.js'

const { values } = parseArgs({
  options: { config: { type: 'string' } },
})
if (!values.config) throw new Error('Protocol inspection requires --config')
const configPath = values.config
const client = publicClient()
await assertPonsRuntime(client)
const [launchConfigCount, launchFee, maxCreatorTaxBps, snipeTaxStartBps, snipeTaxSeconds] = await Promise.all([
  client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'launchConfigCount' }),
  client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'launchFee' }),
  client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'maxCreatorTaxBps' }),
  client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxStartBps' }),
  client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxSeconds' }),
])
const configured = await readLaunchConfig(configPath)
const [selected, economics] = await Promise.all([
  client.readContract({
    address: PONS_V2_FACTORY,
    abi: factoryAbi,
    functionName: 'getLaunchConfig',
    args: [launchConfigId(configured.launchConfigId)],
  }),
  client.readContract({
    address: PONS_V2_FACTORY,
    abi: factoryAbi,
    functionName: 'previewLaunchEconomics',
    args: [launchConfigId(configured.launchConfigId), NATIVE_PAIR_TOKEN],
  }),
])
console.log(JSON.stringify({
  chainId: await client.getChainId(),
  factory: PONS_V2_FACTORY,
  launchConfigCount: launchConfigCount.toString(),
  launchFeeWei: launchFee.toString(),
  maxCreatorTaxBps: maxCreatorTaxBps.toString(),
  snipeTaxStartBps: snipeTaxStartBps.toString(),
  snipeTaxSeconds: snipeTaxSeconds.toString(),
  selectedLaunchConfig: selected,
  nativeExpectedEconomics: economics,
  readOnly: true,
}, (_key, value: unknown) => typeof value === 'bigint' ? value.toString() : value, 2))
