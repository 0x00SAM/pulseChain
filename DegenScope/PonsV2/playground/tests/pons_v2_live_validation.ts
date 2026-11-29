import { spawn } from "node:child_process"
import { createServer, type IncomingMessage } from "node:http"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { setTimeout as delay } from "node:timers/promises"

import {
  createPublicClient,
  decodeEventLog,
  decodeFunctionData,
  getAddress,
  http,
  toHex,
  type Address,
  type Hex,
  type PublicClient,
} from "viem"
import type { LocalAccount, WalletClient } from "viem/accounts"

import { runCoordinator } from "../../src/coordinator.js"
import { parseVerifiedLaunchHandoff, type VerifiedLaunchHandoff } from "../../src/handoff.js"
import { readCoordinatorConfig, readLaunchConfig, writeJson } from "../../src/io.js"
import {
  PONS_V2_FACTORY,
  PONS_V2_LAUNCH_AND_BUY,
  ROBINHOOD_CHAIN,
  rpcUrl,
  type CoordinatorConfig,
  type LaunchConfig,
} from "../../src/network.js"
import { curveAbi, factoryAbi, launchAndBuyAbi } from "../../src/pons-abi.js"
import { minimumOutputForBps, proveBuyerBatch } from "../../src/curve-math.js"
import {
  executePonsLaunch,
  prepareBuyerCalldata,
  validateHandoffOnChain,
} from "../../src/launch-execution.js"
import type { ResolvedBuyer } from "../../src/preflight.js"
import { HeadFeed, waitForAllZeroTaxes } from "../../src/tax-gate.js"

const LIVE_HANDOFF_TRANSACTION =
  "0xb8d767a0adeb3391929b8760172e730e534ec7a46c786cfb931387579aae4548" as Hex
const DONOR_LIVE_RUN = "research/launches/live-coordinated-20260805.json"
const DONOR_LAA_RUN = "research/launches/live-laa-coordinated-20260805.json"
const OUTPUT_DIRECTORY = resolve(
  process.cwd(),
  "../playground/out/pons_v2_standalone_live_validation",
)

const readOnlyMethods = new Set([
  "eth_blockNumber",
  "eth_call",
  "eth_chainId",
  "eth_estimateGas",
  "eth_feeHistory",
  "eth_gasPrice",
  "eth_getBalance",
  "eth_getAccountInfo",
  "eth_getBlockByHash",
  "eth_getBlockByNumber",
  "eth_getCode",
  "eth_getLogs",
  "eth_getProof",
  "eth_getStorageAt",
  "eth_getTransactionByHash",
  "eth_getTransactionCount",
  "eth_getTransactionReceipt",
  "net_version",
  "web3_clientVersion",
])

type JsonRpcRequest = { method?: string; id?: number | string | null }
type DonorBuyer = { id: string; signer: Address; recipient: Address }

function assert(condition: boolean, label: string): asserts condition {
  if (!condition) throw new Error(`validation_failed:${label}`)
}

function accountAt(address: Address): LocalAccount {
  return { address } as LocalAccount
}

function buyerSet(
  config: CoordinatorConfig,
  identities: readonly DonorBuyer[],
): ResolvedBuyer[] {
  return config.buyers.map((buyer) => {
    const identity = identities.find((candidate) => candidate.id === buyer.id)
    assert(identity !== undefined, `missing_donor_identity_${buyer.id}`)
    const signer = getAddress(identity.signer)
    const recipient = buyer.recipient === "self" ? signer : getAddress(buyer.recipient)
    return {
      id: buyer.id,
      account: accountAt(signer),
      signer,
      recipient,
      amountWei: BigInt(buyer.amountWei),
      slippageBps: buyer.slippageBps,
    }
  })
}

async function readJsonFile(path: string): Promise<Record<string, any>> {
  return JSON.parse(await readFile(path, "utf8")) as Record<string, any>
}

async function donorIdentities(): Promise<{
  creator: Address
  buyers: DonorBuyer[]
}> {
  const coordinated = await readJsonFile(DONOR_LIVE_RUN)
  const laa = await readJsonFile(DONOR_LAA_RUN)
  const buyers = (coordinated.coordinator.buyers as Array<Record<string, unknown>>)
    .filter((buyer) => typeof buyer.id === "string" && typeof buyer.signer === "string")
    .map((buyer) => ({
      id: buyer.id as string,
      signer: getAddress(buyer.signer as string),
      recipient: getAddress((buyer.recipient ?? buyer.signer) as string),
    }))
  return {
    creator: getAddress(laa.coordinator.creator.signer as string),
    buyers,
  }
}

async function startReadOnlyProxy(upstreamUrl: string): Promise<{
  url: string
  close: () => Promise<void>
  blockedMethods: Set<string>
}> {
  const blockedMethods = new Set<string>()
  const server = createServer(async (request: IncomingMessage, response) => {
    const chunks: Buffer[] = []
    for await (const chunk of request) chunks.push(Buffer.from(chunk))
    let payload: JsonRpcRequest | JsonRpcRequest[]
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString("utf8")) as JsonRpcRequest | JsonRpcRequest[]
    } catch {
      response.writeHead(400).end()
      return
    }
    const requests = Array.isArray(payload) ? payload : [payload]
    const disallowed = requests.find((item) =>
      typeof item.method !== "string" || !readOnlyMethods.has(item.method))
    if (disallowed) {
      const method = disallowed.method ?? "unknown"
      blockedMethods.add(method)
      const body = requests.map((item) => ({
        jsonrpc: "2.0",
        id: item.id ?? null,
        error: { code: -32000, message: "Blocked by no-broadcast validation proxy" },
      }))
      response.writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify(Array.isArray(payload) ? body : body[0]))
      return
    }
    try {
      const upstream = await fetch(upstreamUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: Buffer.concat(chunks),
      })
      response.writeHead(upstream.status, { "content-type": "application/json" })
        .end(Buffer.from(await upstream.arrayBuffer()))
    } catch {
      response.writeHead(502, { "content-type": "application/json" })
        .end(JSON.stringify({
          jsonrpc: "2.0",
          id: Array.isArray(payload) ? null : payload.id ?? null,
          error: { code: -32001, message: "Upstream read-only RPC unavailable" },
        }))
    }
  })
  await new Promise<void>((resolvePromise, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject)
      resolvePromise()
    })
  })
  const address = server.address()
  if (!address || typeof address === "string") throw new Error("proxy_bind_failed")
  return {
    url: `http://127.0.0.1:${address.port}`,
    blockedMethods,
    close: () => new Promise((resolvePromise, reject) => {
      server.close((error) => error ? reject(error) : resolvePromise())
    }),
  }
}

async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((resolvePromise, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject)
      resolvePromise()
    })
  })
  const address = server.address()
  if (!address || typeof address === "string") throw new Error("port_allocation_failed")
  const { port } = address
  await new Promise<void>((resolvePromise, reject) => {
    server.close((error) => error ? reject(error) : resolvePromise())
  })
  return port
}

async function localRpc(url: string, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  })
  const data = await response.json() as { error?: { message?: string }; result?: unknown }
  if (!response.ok || data.error) throw new Error(`local_rpc_failed:${method}`)
  return data.result
}

async function startAnvilFork(proxyUrl: string, blockNumber: bigint): Promise<{
  client: PublicClient
  url: string
  process: ReturnType<typeof spawn>
}> {
  const port = await freePort()
  const url = `http://127.0.0.1:${port}`
  const child = spawn("anvil", [
    "--fork-url", proxyUrl,
    "--fork-block-number", blockNumber.toString(),
    "--chain-id", "4663",
    "--host", "127.0.0.1",
    "--port", String(port),
    "--no-mining",
  ], { stdio: "ignore" })
  const client = createPublicClient({ chain: ROBINHOOD_CHAIN, transport: http(url, { retryCount: 0 }) })
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) throw new Error("anvil_exited_before_ready")
    try {
      const chainId = await client.getChainId()
      const actualBlock = await client.getBlockNumber()
      if (chainId === 4663 && actualBlock === blockNumber) return { client, url, process: child }
    } catch {
      await delay(500)
    }
  }
  child.kill("SIGTERM")
  throw new Error("anvil_fork_start_timeout")
}

async function verifiedHandoff(client: PublicClient): Promise<VerifiedLaunchHandoff> {
  const [transaction, receipt] = await Promise.all([
    client.getTransaction({ hash: LIVE_HANDOFF_TRANSACTION }),
    client.getTransactionReceipt({ hash: LIVE_HANDOFF_TRANSACTION }),
  ])
  assert(receipt.status === "success", "handoff_receipt_success")
  assert(receipt.transactionHash.toLowerCase() === LIVE_HANDOFF_TRANSACTION.toLowerCase(), "handoff_receipt_hash")
  assert(transaction.to !== null && getAddress(transaction.to) === PONS_V2_LAUNCH_AND_BUY, "handoff_forwarder_target")
  const decoded = decodeFunctionData({ abi: launchAndBuyAbi, data: transaction.input })
  assert(decoded.functionName === "launchAndBuy", "handoff_entrypoint")
  const args = decoded.args
  assert(args[4] > 0n, "handoff_creator_positive_minimum")
  assert(args[6].length === 0, "handoff_empty_exemptions")
  const launchLog = receipt.logs.find((log) =>
    log.address.toLowerCase() === PONS_V2_FACTORY.toLowerCase())
  assert(launchLog !== undefined, "handoff_factory_event_present")
  const launchEvent = decodeEventLog({
    abi: factoryAbi,
    eventName: "TokenLaunched",
    data: launchLog.data,
    topics: launchLog.topics,
  })
  assert(launchEvent.args.launchConfigId === args[1], "handoff_config_id_calldata_event")
  assert(getAddress(transaction.from) === getAddress(launchEvent.args.deployer), "handoff_sender_deployer")
  assert(getAddress(launchEvent.args.pairToken) === "0x0000000000000000000000000000000000000000", "handoff_native_pair")
  const curve = getAddress(launchEvent.args.curve)
  const curveLogs = receipt.logs.filter((log) => log.address.toLowerCase() === curve.toLowerCase())
  const buys = curveLogs.flatMap((log) => {
    try {
      const event = decodeEventLog({ abi: curveAbi, eventName: "CurveBuy", data: log.data, topics: log.topics })
      return [{ buyer: getAddress(event.args.buyer), ...event.args }]
    } catch {
      return []
    }
  })
  const creatorRecipient = getAddress(args[5])
  const creatorBuys = buys.filter((buy) => getAddress(buy.recipient) === creatorRecipient)
  assert(creatorBuys.length === 1, "handoff_single_creator_buy")
  const creatorBuy = creatorBuys[0]
  assert(creatorBuy !== undefined, "handoff_creator_buy_present")
  assert(creatorBuy.buyer === getAddress(transaction.from) || creatorBuy.buyer === PONS_V2_LAUNCH_AND_BUY,
    "handoff_creator_buy_sender")
  const refundEvents = curveLogs.flatMap((log) => {
    try {
      const event = decodeEventLog({
        abi: curveAbi,
        eventName: "CurveBuyRefunded",
        data: log.data,
        topics: log.topics,
      })
      return [{ buyer: getAddress(event.args.buyer), refund: event.args.refund }]
    } catch {
      return []
    }
  })
  const creatorRefunds = refundEvents.filter((event) => event.buyer === creatorBuy.buyer)
  assert(creatorRefunds.length <= 1, "handoff_single_creator_refund")
  const creatorRefund = creatorRefunds[0]?.refund ?? 0n
  let creatorSnipeTax = 0n
  for (const log of curveLogs) {
    try {
      const event = decodeEventLog({
        abi: curveAbi,
        eventName: "SnipeTaxCharged",
        data: log.data,
        topics: log.topics,
      })
      if (getAddress(event.args.recipient) === creatorRecipient) creatorSnipeTax += event.args.amount
    } catch {
      // A different verified event or non-snipe-tax log is ignored here.
    }
  }
  const block = await client.getBlock({ blockNumber: receipt.blockNumber })
  const [factoryState, launchFee, curveFeeBps, snipeTaxStartBps, snipeTaxSeconds] = await Promise.all([
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: "getLaunchedToken",
      args: [getAddress(launchEvent.args.token)],
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: "launchFee", blockNumber: receipt.blockNumber }),
    client.readContract({ address: curve, abi: curveAbi, functionName: "feeBps", blockNumber: receipt.blockNumber }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: "snipeTaxStartBps", blockNumber: receipt.blockNumber }),
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: "snipeTaxSeconds", blockNumber: receipt.blockNumber }),
  ])
  const tokenParams = args[0]
  const handoff = parseVerifiedLaunchHandoff({
    schemaVersion: 2,
    status: "verified",
    chainId: 4663,
    factory: PONS_V2_FACTORY,
    launchAndBuyForwarder: PONS_V2_LAUNCH_AND_BUY,
    launchTransaction: LIVE_HANDOFF_TRANSACTION,
    launchBlock: receipt.blockNumber.toString(),
    launchBlockTimestamp: block.timestamp.toString(),
    launchSender: getAddress(transaction.from),
    entrypoint: "launch_and_buy",
    launchLogIndex: Number(launchLog.logIndex),
    salt: tokenParams.salt,
    name: tokenParams.name,
    symbol: tokenParams.symbol,
    logo: tokenParams.logo,
    description: tokenParams.description,
    socials: tokenParams.socials,
    token: getAddress(launchEvent.args.token),
    curve,
    deployer: getAddress(launchEvent.args.deployer),
    creatorFeeRecipient: getAddress(tokenParams.creatorFeeRecipient),
    creatorBuyRecipient: creatorRecipient,
    launchConfigId: launchEvent.args.launchConfigId.toString(),
    pairToken: getAddress(launchEvent.args.pairToken),
    expectedEconomics: tokenParams.expectedEconomics,
    creatorRequestedQuoteInput: args[3].toString(),
    creatorConfiguredMinimumOutput: args[4].toString(),
    creatorActualQuoteInput: creatorBuy.quoteIn.toString(),
    creatorTokensReceived: creatorBuy.tokensOut.toString(),
    creatorRefund: creatorRefund.toString(),
    creatorBaseFee: creatorBuy.fee.toString(),
    creatorTax: creatorBuy.tax.toString(),
    creatorTaxBps: tokenParams.creatorTaxBps.toString(),
    buybackEnabled: tokenParams.buybackEnabled,
    creatorSnipeTax: creatorSnipeTax.toString(),
    declaredSnipeTaxExemptions: args[6],
    snipeTaxStartBps: snipeTaxStartBps.toString(),
    snipeTaxSeconds: snipeTaxSeconds.toString(),
    phase: Number(factoryState.phase) as 0,
    graduationThreshold: launchEvent.args.graduationThreshold.toString(),
    verificationTimestamp: new Date().toISOString(),
  })
  assert(transaction.value === launchFee + args[3], "handoff_launch_value")
  assert(factoryState.exists && Number(factoryState.phase) === 0, "handoff_historical_factory_state")
  assert(creatorBuy.quoteIn + creatorRefund === args[3], "handoff_creator_refund_reconciled")
  assert(creatorBuy.tax === creatorBuy.quoteIn * BigInt(tokenParams.creatorTaxBps) / 10_000n,
    "handoff_creator_tax_math")
  assert(creatorSnipeTax === 0n, "handoff_creator_zero_snipe_tax")
  return handoff
}

async function validateLiveTaxGate(
  client: PublicClient,
  handoff: VerifiedLaunchHandoff,
  buyers: readonly ResolvedBuyer[],
): Promise<{ blockNumber: string; source: string; taxes: Record<string, string> }> {
  const feed = new HeadFeed(client)
  await feed.start()
  try {
    const liveHead = feed.latest()
    assert(liveHead !== undefined, "tax_feed_head_available")
    const taxResult = await waitForAllZeroTaxes({
      client,
      feed,
      curve: getAddress(handoff.curve),
      recipients: buyers.map((buyer) => buyer.recipient),
      launchTimestamp: BigInt(handoff.launchBlockTimestamp),
      liveWindowSeconds: BigInt(handoff.snipeTaxSeconds),
    })
    return {
      blockNumber: taxResult.blockNumber.toString(),
      source: feed.mode,
      taxes: Object.fromEntries([...taxResult.taxBpsByRecipient].map(([recipient, tax]) => [recipient, tax.toString()])),
    }
  } finally {
    feed.stop()
  }
}

async function main(): Promise<void> {
  process.loadEnvFile("../.env")
  const remoteClient = createPublicClient({
    chain: ROBINHOOD_CHAIN,
    transport: http(rpcUrl(), { retryCount: 0, timeout: 10_000 }),
  })
  const [launchConfig, coordinatorConfig, fourBuyerConfig, identities, donorRun] = await Promise.all([
    readLaunchConfig("config/instant-launch.json"),
    readCoordinatorConfig("config/buyer-batch.json"),
    readCoordinatorConfig("config/buyer-batch.example.json"),
    donorIdentities(),
    readJsonFile(DONOR_LIVE_RUN),
  ])
  const buyers = buyerSet(coordinatorConfig, identities.buyers)
  const fourBuyers = buyerSet(fourBuyerConfig, identities.buyers)
  const handoff = await verifiedHandoff(remoteClient)
  await validateHandoffOnChain(remoteClient, handoff)
  const remoteHead = await remoteClient.getBlockNumber()
  const liveTaxGate = await validateLiveTaxGate(remoteClient, handoff, fourBuyers)
  const configuredOpeningBuyRecipient = launchConfig.coordinator.creatorBuy?.recipient
    ? getAddress(launchConfig.coordinator.creatorBuy.recipient)
    : getAddress(identities.creator)
  const configuredLaunchAutomaticExemptIdentities = {
    launcher: getAddress(identities.creator),
    deployer: getAddress(identities.creator),
    creatorFeeRecipient: getAddress(launchConfig.creatorFeeRecipient),
    creatorOpeningBuyRecipient: configuredOpeningBuyRecipient,
  }
  const verifiedExistingCurveAutomaticExemptIdentities = {
    launcher: getAddress(handoff.launchSender),
    deployer: getAddress(handoff.deployer),
    creatorFeeRecipient: getAddress(handoff.creatorFeeRecipient),
    creatorOpeningBuyRecipient: getAddress(handoff.creatorBuyRecipient),
  }
  const automaticExemptAddressSet = new Set(
    [
      ...Object.values(configuredLaunchAutomaticExemptIdentities),
      ...Object.values(verifiedExistingCurveAutomaticExemptIdentities),
    ].map((address) => address.toLowerCase()),
  )
  for (const buyer of fourBuyers) {
    assert(
      !automaticExemptAddressSet.has(buyer.recipient.toLowerCase()),
      `secondary_recipient_overlaps_automatic_exemption_${buyer.id}`,
    )
  }
  const liveExemptionChecks = await Promise.all(fourBuyers.map(async (buyer) => {
    const exempt = await remoteClient.readContract({
      address: getAddress(handoff.curve),
      abi: curveAbi,
      functionName: "snipeTaxExempt",
      args: [buyer.recipient],
      blockNumber: remoteHead,
    })
    assert(exempt === false, `live_secondary_recipient_is_exempt_${buyer.id}`)
    return { id: buyer.id, recipient: buyer.recipient, snipeTaxExempt: exempt }
  }))
  const [liveLaunchFee, liveCreatorBalance, liveBuyerBalances] = await Promise.all([
    remoteClient.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: "launchFee", blockNumber: remoteHead }),
    remoteClient.getBalance({ address: identities.creator, blockNumber: remoteHead }),
    Promise.all(fourBuyers.map(async (buyer) => ({
      id: buyer.id,
      address: buyer.signer,
      amountWei: buyer.amountWei,
      balanceWei: await remoteClient.getBalance({ address: buyer.signer, blockNumber: remoteHead }),
    }))),
  ])
  const creatorLaunchRequiredWei = liveLaunchFee + BigInt(launchConfig.coordinator.creatorBuy?.amountWei ?? "0")
  const activeAmounts = new Map(coordinatorConfig.buyers.map((buyer) => [buyer.id, BigInt(buyer.amountWei)]))
  const liveFundingChecks = {
    blockNumber: remoteHead.toString(),
    creator: {
      address: identities.creator,
      balanceWei: liveCreatorBalance.toString(),
      launchFeeWei: liveLaunchFee.toString(),
      configuredOpeningBuyWei: launchConfig.coordinator.creatorBuy?.amountWei ?? "0",
      requiredBeforeGasWei: creatorLaunchRequiredWei.toString(),
      coversValueBeforeGas: liveCreatorBalance >= creatorLaunchRequiredWei,
    },
    buyers: liveBuyerBalances.map((buyer) => ({
      id: buyer.id,
      address: buyer.address,
      balanceWei: buyer.balanceWei.toString(),
      activeConfiguredInputWei: (activeAmounts.get(buyer.id) ?? 0n).toString(),
      fourBuyerExampleInputWei: buyer.amountWei.toString(),
      coversActiveInput: buyer.balanceWei >= (activeAmounts.get(buyer.id) ?? 0n),
      coversExampleInput: buyer.balanceWei >= buyer.amountWei,
    })),
  }
  const proxy = await startReadOnlyProxy(rpcUrl())
  let fork: Awaited<ReturnType<typeof startAnvilFork>> | undefined
  let creatorSendCalls = 0
  let buyerSendCalls = 0
  try {
    fork = await startAnvilFork(proxy.url, remoteHead)
    const localClient = fork.client
    for (const address of [identities.creator, ...identities.buyers.map((buyer) => buyer.signer)]) {
      await localRpc(fork.url, "anvil_setBalance", [address, toHex(10n ** 20n)])
    }

    const creatorAccount = accountAt(identities.creator)
    const creatorWallet = {
      sendTransaction: async (): Promise<never> => {
        creatorSendCalls += 1
        throw new Error("broadcast_guard_creator")
      },
    } as unknown as WalletClient
    const launchAttemptPath = resolve(OUTPUT_DIRECTORY, "creator-launch-dry-run.json")
    const launchResult = await executePonsLaunch({
      client: localClient,
      account: creatorAccount,
      wallet: creatorWallet,
      config: launchConfig,
      buyers,
      confirmLive: false,
      attemptPath: launchAttemptPath,
    })
    assert(launchResult.status === "simulated", "creator_launch_dry_run_status")
    assert(launchResult.configuredMinimumOutput > 0n, "creator_launch_positive_final_minimum")
    assert(creatorSendCalls === 0, "creator_no_send_invoked")

    const buyerWalletClients = new Map<string, WalletClient>()
    for (const buyer of buyers) {
      buyerWalletClients.set(buyer.id, {
        sendTransaction: async (): Promise<never> => {
          buyerSendCalls += 1
          throw new Error("broadcast_guard_buyer")
        },
      } as unknown as WalletClient)
    }
    const localHead = await localClient.getBlockNumber()
    const [reserves, sellableTokens, feeBps, creatorTaxBps, readyToGraduate, graduated] = await Promise.all([
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "getReserves", blockNumber: localHead }),
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "sellableTokens", blockNumber: localHead }),
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "feeBps", blockNumber: localHead }),
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "creatorTaxBps", blockNumber: localHead }),
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "readyToGraduate", blockNumber: localHead }),
      localClient.readContract({ address: getAddress(handoff.curve), abi: curveAbi, functionName: "graduated", blockNumber: localHead }),
    ])
    const fourBuyerProof = proveBuyerBatch({
      quoteReserve: reserves[0],
      tokenReserve: reserves[1],
      sellableTokens,
      feeBps,
      creatorTaxBps,
    }, fourBuyers.map((buyer) => ({
      id: buyer.id,
      amountWei: buyer.amountWei,
      slippageBps: buyer.slippageBps,
    })))
    assert(!readyToGraduate && !graduated, "four_buyer_curve_phase_0")
    assert(fourBuyerProof.safe && fourBuyerProof.permutationCount === 24, "four_buyer_24_order_proof")
    const fourBuyerProofSummary = {
      safe: fourBuyerProof.safe,
      permutationCount: fourBuyerProof.permutationCount,
      allOrdersSafe: fourBuyerProof.orders.every((order) => order.violations.length === 0),
      worstInternalOutputByBuyer: Object.fromEntries(
        Object.entries(fourBuyerProof.worstOutputByBuyer).map(([id, output]) => [id, output.toString()]),
      ),
      positiveMinimumAfterExternalSlippage: Object.fromEntries(fourBuyers.map((buyer) => [
        buyer.id,
        minimumOutputForBps(
          fourBuyerProof.worstOutputByBuyer[buyer.id] ?? 0n,
          buyer.slippageBps,
        ).toString(),
      ])),
      snapshot: {
        blockNumber: localHead.toString(),
        quoteReserve: reserves[0].toString(),
        tokenReserve: reserves[1].toString(),
        sellableTokens: sellableTokens.toString(),
        feeBps: feeBps.toString(),
        creatorTaxBps: creatorTaxBps.toString(),
        snipeTaxBps: "0",
      },
    }
    const fixedForkHeadFeed = {
      mode: "http" as const,
      latest: () => localHead,
      next: async (after: bigint, _timeoutMs: number): Promise<bigint | undefined> =>
        localHead > after ? localHead : undefined,
      failure: () => undefined,
      stop: () => undefined,
    }
    const buyerOutPath = resolve(OUTPUT_DIRECTORY, "buyer-coordinator-dry-run.json")
    const result = await runCoordinator({
      client: localClient,
      handoff,
      config: coordinatorConfig,
      buyers,
      preencodedBuyers: prepareBuyerCalldata(buyers),
      walletClients: buyerWalletClients,
      confirmLive: false,
      headFeed: fixedForkHeadFeed as unknown as HeadFeed,
      outPath: buyerOutPath,
    })
    assert(buyerSendCalls === 0, "buyer_no_send_invoked")
    assert(result.status === "completed", "buyer_coordinator_simulation_completed")
    assert(result.buyers.length === buyers.length && result.buyers.every((buyer) =>
      buyer.status === "simulated" && BigInt(buyer.minimumOutput ?? "0") > 0n), "buyer_results_simulated_positive")

    const fourBuyerWalletClients = new Map<string, WalletClient>()
    for (const buyer of fourBuyers) {
      fourBuyerWalletClients.set(buyer.id, {
        sendTransaction: async (): Promise<never> => {
          buyerSendCalls += 1
          throw new Error("broadcast_guard_four_buyer")
        },
      } as unknown as WalletClient)
    }
    const fourBuyerOutPath = resolve(OUTPUT_DIRECTORY, "four-buyer-coordinator-dry-run.json")
    const fourBuyerResult = await runCoordinator({
      client: localClient,
      handoff,
      config: fourBuyerConfig,
      buyers: fourBuyers,
      preencodedBuyers: prepareBuyerCalldata(fourBuyers),
      walletClients: fourBuyerWalletClients,
      confirmLive: false,
      headFeed: fixedForkHeadFeed as unknown as HeadFeed,
      outPath: fourBuyerOutPath,
    })
    assert(buyerSendCalls === 0, "four_buyer_no_send_invoked")
    assert(fourBuyerResult.status === "completed", "four_buyer_coordinator_simulation_completed")
    assert(fourBuyerResult.buyers.length === fourBuyers.length && fourBuyerResult.buyers.every((buyer) =>
      buyer.status === "simulated" && BigInt(buyer.minimumOutput ?? "0") > 0n), "four_buyer_results_positive")
    for (const buyer of fourBuyers) {
      const expectedMinimum = minimumOutputForBps(
        fourBuyerProof.worstOutputByBuyer[buyer.id] ?? 0n,
        buyer.slippageBps,
      )
      const simulatedBuyer = fourBuyerResult.buyers.find((result) => result.id === buyer.id)
      assert(simulatedBuyer?.minimumOutput === expectedMinimum.toString(), `four_buyer_worst_order_minimum_${buyer.id}`)
    }

    const report = {
      schemaVersion: 1,
      probe: "pons_v2_standalone_live_validation",
      scope: "read_only_live_checks_and_local_fork_simulations",
      noBroadcast: true,
      noRemoteTransactionSend: true,
      chainId: await remoteClient.getChainId(),
      remoteHead: remoteHead.toString(),
      walletIdentities: {
        source: "historical Uniswap donor live result; addresses only, no private keys loaded",
        creator: identities.creator,
        buyers: buyers.map((buyer) => ({ id: buyer.id, signer: buyer.signer, recipient: buyer.recipient })),
      },
      verifiedExistingHandoff: {
        launchTransaction: handoff.launchTransaction,
        launchBlock: handoff.launchBlock,
        token: handoff.token,
        curve: handoff.curve,
        launchConfigId: handoff.launchConfigId,
        creatorConfiguredMinimumOutput: handoff.creatorConfiguredMinimumOutput,
        exemptionsCount: handoff.declaredSnipeTaxExemptions.length,
        status: "live_chain_revalidated",
      },
      automaticExemptionIdentityChecks: {
        blockNumber: remoteHead.toString(),
        secondaryRecipientsDistinct: true,
        configuredLaunchProtectedIdentities: configuredLaunchAutomaticExemptIdentities,
        verifiedExistingCurveProtectedIdentities: verifiedExistingCurveAutomaticExemptIdentities,
      },
      liveExemptionChecks: {
        blockNumber: remoteHead.toString(),
        curve: getAddress(handoff.curve),
        selector: "snipeTaxExempt(address)",
        recipients: liveExemptionChecks,
      },
      liveTaxGate,
      liveFundingChecks,
      localFork: {
        chainId: await localClient.getChainId(),
        blockNumber: localHead.toString(),
        balanceOverrides: "local fork only",
        proxyAllowedReadMethodsOnly: true,
        proxyBlockedMethods: [...proxy.blockedMethods],
      },
      creatorLaunchSimulation: {
        status: launchResult.status,
        token: launchResult.token,
        curve: launchResult.curve,
        probeTokensOut: launchResult.probeTokensOut.toString(),
        positiveMinimumTokensOut: launchResult.configuredMinimumOutput.toString(),
        gasEstimate: launchResult.gasEstimate.toString(),
        attemptArtifact: launchAttemptPath,
        sendCalls: creatorSendCalls,
      },
      buyerCoordinatorSimulation: {
        status: result.status,
        dispatchMode: result.dispatchMode,
        taxReleaseHead: result.taxReleaseHead,
        taxSource: result.taxSource,
        buyers: result.buyers,
        totalInputWei: result.totalInputWei,
        resultArtifact: buyerOutPath,
        sendCalls: buyerSendCalls,
      },
      fourBuyerCapabilitySimulation: {
        status: fourBuyerResult.status,
        dispatchMode: fourBuyerResult.dispatchMode,
        taxReleaseHead: fourBuyerResult.taxReleaseHead,
        taxSource: fourBuyerResult.taxSource,
        buyers: fourBuyerResult.buyers,
        totalInputWei: fourBuyerResult.totalInputWei,
        resultArtifact: fourBuyerOutPath,
        sendCalls: buyerSendCalls,
        permutationProof: fourBuyerProofSummary,
      },
      donorConfigurationSource: DONOR_LIVE_RUN,
      activeCoordinatorBuyerCount: coordinatorConfig.buyers.length,
      donorRolesAvailable: (donorRun.coordinator.buyers as Array<{ id: string }>).map((buyer) => buyer.id),
    }
    await writeJson(resolve(OUTPUT_DIRECTORY, "live-validation.json"), report)
    console.log(JSON.stringify({
      status: "passed",
      output: resolve(OUTPUT_DIRECTORY, "live-validation.json"),
      liveHead: report.remoteHead,
      handoff: handoff.launchTransaction,
      liveTaxGate,
      liveFundingChecks,
      creatorLaunchSimulation: report.creatorLaunchSimulation,
      buyerCoordinatorSimulation: report.buyerCoordinatorSimulation,
      fourBuyerCapabilitySimulation: report.fourBuyerCapabilitySimulation,
      remoteTransactionSendMethodsBlocked: true,
      sendCalls: { creator: creatorSendCalls, buyers: buyerSendCalls },
    }, null, 2))
  } finally {
    if (fork?.process.exitCode === null) fork.process.kill("SIGTERM")
    await proxy.close()
  }
}

main().catch((error: unknown) => {
  const err = error as { name?: string; code?: string }
  console.error(JSON.stringify({
    status: "failed",
    errorName: err.name ?? "Error",
    errorCode: err.code ?? null,
    stage: error instanceof Error && error.message.startsWith("validation_failed:")
      ? error.message.slice("validation_failed:".length)
      : "read_only_pipeline",
  }))
  process.exitCode = 1
})
