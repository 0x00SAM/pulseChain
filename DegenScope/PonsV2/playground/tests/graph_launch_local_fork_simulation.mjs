import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

import { createPublicClient, formatEther, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

const projectRoot = resolve(process.cwd(), '..')
const outputRoot = resolve(projectRoot, 'playground/out/pons_graph_launch_simulation')
const launchConfigPath = resolve(process.cwd(), 'config/instant-launch.json')
const launchConfig = JSON.parse(await readFile(launchConfigPath, 'utf8'))
const saltTag = launchConfig.salt.slice(2, 10).toLowerCase()
const outputDirectory = resolve(outputRoot, saltTag)
const launchArtifactPath = resolve(outputDirectory, 'launch-attempt.json')
const handoffPath = resolve(outputDirectory, 'handoff.json')
const coordinatorPath = resolve(outputDirectory, 'buyer-coordinator.json')
const setupPath = resolve(outputDirectory, 'simulation-setup.json')

const readMethods = new Set([
  'eth_blockNumber', 'eth_call', 'eth_chainId', 'eth_estimateGas', 'eth_feeHistory',
  'eth_gasPrice', 'eth_maxPriorityFeePerGas', 'eth_getBalance', 'eth_getBlockByHash',
  'eth_getBlockByNumber', 'eth_getCode', 'eth_getLogs', 'eth_getProof',
  'eth_getStorageAt', 'eth_getTransactionByHash', 'eth_getTransactionReceipt',
  'eth_getTransactionCount', 'eth_getBlockReceipts', 'eth_getBlockTransactionCountByHash',
  'eth_getBlockTransactionCountByNumber', 'eth_getUncleCountByBlockHash',
  'eth_getUncleCountByBlockNumber', 'eth_getAccountInfo', 'eth_syncing', 'net_version',
  'web3_clientVersion',
])

function parseEnv(text) {
  const values = new Map()
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (match) values.set(match[1], match[2].replace(/^['"]|['"]$/g, ''))
  }
  return values
}

async function firstAvailablePort() {
  const server = createServer()
  await new Promise((resolvePromise, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject)
      resolvePromise()
    })
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('local_port_allocation_failed')
  await new Promise((resolvePromise, reject) => {
    server.close((error) => error ? reject(error) : resolvePromise())
  })
  return address.port
}

async function startReadOnlyProxy(upstreamUrl) {
  const blockedMethods = new Set()
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(Buffer.from(chunk))
    let payload
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      response.writeHead(400).end()
      return
    }
    const requests = Array.isArray(payload) ? payload : [payload]
    const replies = await Promise.all(requests.map(async (item) => {
      const method = typeof item?.method === 'string' ? item.method : ''
      if (!readMethods.has(method)) {
        blockedMethods.add(method || 'invalid_method')
        return {
          jsonrpc: '2.0', id: item?.id ?? null,
          error: { code: -32000, message: 'Blocked by local-fork read-only proxy' },
        }
      }
      try {
        const upstream = await fetch(upstreamUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(item),
          signal: AbortSignal.timeout(15_000),
        })
        return await upstream.json()
      } catch {
        return {
          jsonrpc: '2.0', id: item?.id ?? null,
          error: { code: -32001, message: 'Upstream read-only RPC unavailable' },
        }
      }
    }))
    response.writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify(Array.isArray(payload) ? replies : replies[0]))
  })
  await new Promise((resolvePromise, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject)
      resolvePromise()
    })
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('read_only_proxy_bind_failed')
  return {
    url: `http://127.0.0.1:${address.port}`,
    blockedMethods,
    close: () => new Promise((resolvePromise, reject) => {
      server.close((error) => error ? reject(error) : resolvePromise())
    }),
  }
}

function loadAccount(key, alias) {
  if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error(`missing_or_invalid_graph_key:${alias}`)
  }
  return privateKeyToAccount(key)
}

function waitForExit(child, timeoutMs) {
  return new Promise((resolvePromise, reject) => {
    const stdout = []
    const stderr = []
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs)
    child.stdout.on('data', (chunk) => stdout.push(Buffer.from(chunk)))
    child.stderr.on('data', (chunk) => stderr.push(Buffer.from(chunk)))
    child.once('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.once('close', (code, signal) => {
      clearTimeout(timer)
      resolvePromise({
        code,
        signal,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
      })
    })
  })
}

await mkdir(outputDirectory, { recursive: true, mode: 0o700 })
for (const path of [launchArtifactPath, handoffPath, coordinatorPath]) {
  try {
    await stat(path)
    throw new Error('prior_local_fork_artifact_exists; use a fresh launch salt')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
}

const rootEnv = parseEnv(await readFile(resolve(projectRoot, '.env'), 'utf8'))
const graphEnvPath = resolve(projectRoot, '.env.graph-launch.')
const graphFileMode = (await stat(graphEnvPath)).mode & 0o777
if (graphFileMode & 0o077) throw new Error('graph_signer_file_permissions_must_be_0600')
const graphEnv = parseEnv(await readFile(graphEnvPath, 'utf8'))
const rpcName = [
  'ROBINHOOD_RPC_HTTP', 'ROBINHOOD_ALCHEMY_HTTP_1', 'ROBINHOOD_HTTP_URL',
  'ROBINHOOD_HTTP_URL2',
].find((name) => rootEnv.get(name))
if (!rpcName) throw new Error('no_configured_robinhood_http_endpoint')
const upstreamUrl = rootEnv.get(rpcName)

const accounts = new Map([
  ['creator', loadAccount(graphEnv.get('CREATOR_PK'), 'CREATOR_PK')],
  ['buyerA', loadAccount(graphEnv.get('BUYER_A_PK'), 'BUYER_A_PK')],
  ['buyerB', loadAccount(graphEnv.get('BUYER_B_PK'), 'BUYER_B_PK')],
  ['buyerC', loadAccount(graphEnv.get('BUYER_C_PK'), 'BUYER_C_PK')],
  ['buyerD', loadAccount(graphEnv.get('BUYER_D_PK'), 'BUYER_D_PK')],
])

const chain = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [] } },
}
const remoteClient = createPublicClient({
  chain,
  transport: http(upstreamUrl, { retryCount: 0, timeout: 15_000 }),
})
const [chainId, forkBlock] = await Promise.all([
  remoteClient.getChainId(),
  remoteClient.getBlockNumber({ cacheTime: 0 }),
])
if (chainId !== 4663) throw new Error('configured_rpc_is_not_robinhood_chain_4663')
const labels = new Map([
  ['creator', 'Creator'], ['buyerA', 'Buyer A'], ['buyerB', 'Buyer B'],
  ['buyerC', 'Buyer C'], ['buyerD', 'Buyer D'],
])
const balancesAtFork = await Promise.all([...accounts].map(async ([alias, account]) => ({
  alias,
  label: labels.get(alias),
  address: account.address,
  balanceWei: await remoteClient.getBalance({ address: account.address, blockNumber: forkBlock }),
})))

const proxy = await startReadOnlyProxy(upstreamUrl)
const anvilPort = await firstAvailablePort()
const localUrl = `http://127.0.0.1:${anvilPort}`
const anvil = spawn('anvil', [
  '--fork-url', proxy.url,
  '--fork-block-number', forkBlock.toString(),
  '--chain-id', '4663',
  '--host', '127.0.0.1',
  '--port', String(anvilPort),
  '--block-time', '1',
], { stdio: 'ignore' })
let child
try {
  const localClient = createPublicClient({
    chain,
    transport: http(localUrl, { retryCount: 0, timeout: 15_000 }),
  })
  let ready = false
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (anvil.exitCode !== null) throw new Error('anvil_exited_before_ready')
    try {
      if (await localClient.getChainId() === 4663) {
        ready = true
        break
      }
    } catch {
      await delay(500)
    }
  }
  if (!ready) throw new Error('anvil_fork_start_timeout')

  const [liveLaunchFee, liveGasPrice] = await Promise.all([
    localClient.readContract({
      address: '0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e',
      abi: [{ type: 'function', name: 'launchFee', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] }],
      functionName: 'launchFee',
    }),
    localClient.getGasPrice(),
  ])
  const principalRequirements = []
  for (const item of balancesAtFork) {
    const input = item.alias === 'creator'
      ? BigInt(launchConfig.coordinator.creatorBuy.amountWei) + liveLaunchFee
      : BigInt(launchConfig.coordinator.buyers.find((buyer) => buyer.id === item.alias).amountWei)
    if (item.balanceWei < input) {
      throw new Error(`live_signer_balance_below_principal:${item.alias}`)
    }
    principalRequirements.push({
      role: item.label,
      address: item.address,
      inputWei: input.toString(),
      liveBalanceWei: item.balanceWei.toString(),
      principalCovered: true,
    })
  }
  const localHeadBeforeLaunch = await localClient.getBlockNumber()
  const setup = {
    status: 'local_fork_only',
    chainId,
    forkBlock: forkBlock.toString(),
    localHeadBeforeLaunch: localHeadBeforeLaunch.toString(),
    signerFile: '.env.graph-launch.',
    signerFileMode: `0${graphFileMode.toString(8)}`,
    signerWallets: balancesAtFork.map((item) => ({
      role: item.label, address: item.address, liveBalanceWei: item.balanceWei.toString(),
      liveBalanceEth: formatEther(item.balanceWei),
    })),
    simulatedOnlyTopUps: [],
    principalRequirements,
    launchFeeWei: liveLaunchFee.toString(),
    localGasPriceWei: liveGasPrice.toString(),
    upstreamWriteMethodsBlocked: true,
  }
  await (await import('node:fs/promises')).writeFile(setupPath, `${JSON.stringify(setup, null, 2)}\n`)

  const childEnv = {
    PATH: process.env.PATH ?? '',
    HOME: process.env.HOME ?? '',
    ROBINHOOD_RPC_HTTP: localUrl,
    ROBINHOOD_RPC_WSS: '',
    ROBINHOOD_WSS_URL: '',
    ROBINHOOD_WSS_URL2: '',
    ROBINHOOD_WSS_URL3: '',
  }
  for (const [alias, account] of accounts) {
    const envAlias = alias.toUpperCase().replaceAll('-', '_')
    childEnv[`PONS_V2_SIGNER_${envAlias}_PRIVATE_KEY`] = graphEnv.get({
      creator: 'CREATOR_PK', buyerA: 'BUYER_A_PK', buyerB: 'BUYER_B_PK',
      buyerC: 'BUYER_C_PK', buyerD: 'BUYER_D_PK',
    }[alias])
    if (account.address.toLowerCase() !== privateKeyToAccount(childEnv[`PONS_V2_SIGNER_${envAlias}_PRIVATE_KEY`]).address.toLowerCase()) {
      throw new Error(`signer_mapping_mismatch:${alias}`)
    }
  }

  child = spawn(process.execPath, [
    '--import', 'tsx', 'scripts/execute-coordinated-launch.ts',
    '--config', 'config/instant-launch.json',
    '--confirm-live',
    '--out', launchArtifactPath,
    '--handoff-out', handoffPath,
    '--coordinator-out', coordinatorPath,
  ], { cwd: process.cwd(), env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] })
  const execution = await waitForExit(child, 180_000)
  const blockedMethods = [...proxy.blockedMethods]
  if (blockedMethods.length > 0) throw new Error(`upstream_write_method_attempted:${blockedMethods.join(',')}`)
  if (execution.code !== 0) {
    const message = execution.stderr.slice(-2500) || execution.stdout.slice(-2500)
    throw new Error(`local_fork_execution_failed:${message}`)
  }
  let result
  try {
    result = JSON.parse(execution.stdout)
  } catch {
    throw new Error('local_fork_execution_output_not_json')
  }
  const summary = {
    status: result.launchStatus === 'confirmed' && result.coordinator?.status === 'completed'
      ? 'passed'
      : 'incomplete',
    broadcast: 'none_to_robinhood; transactions mined only on local Anvil fork',
    forkBlock: forkBlock.toString(),
    localChainId: 4663,
    launch: result,
    blockedUpstreamMethods: blockedMethods,
    artifacts: {
      setup: setupPath,
      launch: launchArtifactPath,
      handoff: handoffPath,
      coordinator: coordinatorPath,
    },
  }
  await (await import('node:fs/promises')).writeFile(
    resolve(outputDirectory, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`,
  )
  console.log(JSON.stringify(summary, null, 2))
  if (summary.status !== 'passed') process.exitCode = 1
} finally {
  if (child && child.exitCode === null) child.kill('SIGTERM')
  if (anvil.exitCode === null) anvil.kill('SIGTERM')
  await proxy.close()
}
