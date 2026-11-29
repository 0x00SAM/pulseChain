import {
  decodeEventLog,
  getAddress,
  keccak256,
  stringToHex,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from 'viem'

import {
  assertCurrentLaunchState,
  prepareBuyerCalldata,
  validateHandoffOnChain,
  type PreparedBuyer,
} from './launch-execution.js'
import { curveAbi } from './pons-abi.js'
import { ROBINHOOD_CHAIN, type CoordinatorConfig } from './network.js'
import {
  minimumOutputForBps,
  proveBuyerBatch,
  quotePonsBuy,
  type BatchBuyerInput,
  type CurveBuyQuote,
} from './curve-math.js'
import type { ResolvedBuyer } from './preflight.js'
import type { VerifiedLaunchHandoff } from './handoff.js'
import {
  assertRecipientsNonExempt,
  HeadFeed,
  readTaxesAtHead,
  waitForAllZeroTaxes,
  type TaxHeadResult,
} from './tax-gate.js'
import { readJson, writeJson } from './io.js'
import { classifyFailure, type ClassifiedFailure, type FailureClass } from './errors.js'

const CURVE_BUY_TOPIC = keccak256(stringToHex(
  'CurveBuy(address,address,uint256,uint256,uint256,uint256)',
))
const CURVE_REFUND_TOPIC = keccak256(stringToHex('CurveBuyRefunded(address,uint256)'))
const SNIPE_TAX_TOPIC = keccak256(stringToHex('SnipeTaxCharged(address,uint256)'))

export type BuyerExecutionResult = {
  id: string
  status: 'prepared' | 'simulated' | 'confirmed' | 'failed' | 'ambiguous' | 'skipped'
  signer: Address
  recipient: Address
  requestedInputWei: string
  actualInputWei?: string
  tokensReceived?: string
  refundWei?: string
  baseFeeWei?: string
  creatorTaxWei?: string
  snipeTaxWei?: string
  expectedAmountOut?: string
  minimumOutput?: string
  gasEstimate?: string
  transaction?: Hex
  receiptHash?: Hex
  receipt?: {
    transactionHash: Hex
    blockNumber: string
    status: 'success' | 'reverted'
  }
  error?: string
  failureClass?: FailureClass
  underlyingFailureClass?: FailureClass
  contractError?: string
  revertData?: Hex
}

export type CoordinatorRunResult = {
  status: 'disabled' | 'completed' | 'partial' | 'blocked' | 'ambiguous'
  dispatchMode?: 'synchronized_batch' | 'serialized_fallback'
  taxReleaseHead?: string
  taxSource?: 'wss' | 'http'
  buyers: BuyerExecutionResult[]
  totalInputWei: string
  submissionStarted?: boolean
  error?: string
  failureClass?: FailureClass
  contractError?: string
  revertData?: Hex
}

type CurveSnapshot = {
  blockNumber: bigint
  capturedAtMs: number
  quoteReserve: bigint
  tokenReserve: bigint
  sellableTokens: bigint
  feeBps: bigint
  creatorTaxBps: bigint
  taxBpsByRecipient: ReadonlyMap<Address, bigint>
}

type BuyerPlan = {
  buyer: PreparedBuyer
  quote: CurveBuyQuote
  minimumOutput: bigint
  data: Hex
  feeBps: bigint
  creatorTaxBps: bigint
  gasEstimate?: bigint
}

export async function runCoordinator(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  config: CoordinatorConfig
  buyers: readonly ResolvedBuyer[]
  preencodedBuyers?: readonly PreparedBuyer[]
  walletClients: ReadonlyMap<string, WalletClient>
  confirmLive: boolean
  headFeed?: HeadFeed
  outPath: string
}): Promise<CoordinatorRunResult> {
  const totalInputWei = params.config.buyers.reduce((sum, buyer) => sum + BigInt(buyer.amountWei), 0n)
  const results: BuyerExecutionResult[] = params.buyers.map((buyer) => ({
    id: buyer.id,
    status: 'prepared',
    signer: buyer.signer,
    recipient: buyer.recipient,
    requestedInputWei: buyer.amountWei.toString(),
  }))
  const artifact: { handoff: VerifiedLaunchHandoff; config: CoordinatorConfig; confirmLive: boolean; result: CoordinatorRunResult } = {
    handoff: params.handoff,
    config: params.config,
    confirmLive: params.confirmLive,
    result: {
      status: 'blocked',
      buyers: results,
      totalInputWei: totalInputWei.toString(),
      submissionStarted: false,
    },
  }
  const checkpoint = async (): Promise<void> => writeJson(params.outPath, artifact)
  if (!params.config.enabled || params.config.buyers.length === 0) {
    const disabled: CoordinatorRunResult = {
      status: 'disabled',
      buyers: [],
      totalInputWei: totalInputWei.toString(),
    }
    artifact.result = disabled
    await checkpoint()
    return disabled
  }
  if (params.buyers.length !== params.config.buyers.length) {
    throw new Error('Prepared buyer set differs from coordinator configuration')
  }
  assertPreparedBuyersMatchConfig(params.buyers, params.config)
  await assertCoordinatorAttemptReusable(params.outPath, params.handoff)
  for (const buyer of params.buyers) {
    if (!params.walletClients.has(buyer.id)) throw new Error(`Prepared wallet client missing for ${buyer.id}`)
  }
  await validateHandoffOnChain(params.client, params.handoff)
  assertSecondaryRecipientsDisjoint(params.buyers, params.handoff)
  const expectedPreparedBuyers = prepareBuyerCalldata(params.buyers)
  const preparedBuyers: PreparedBuyer[] = params.preencodedBuyers === undefined
    ? expectedPreparedBuyers
    : [...params.preencodedBuyers]
  assertPreparedCalldataMatches(expectedPreparedBuyers, preparedBuyers)
  const feed = params.headFeed ?? new HeadFeed(params.client)
  try {
    if (!params.headFeed) await feed.start()
    const firstHead = feed.latest() ?? await params.client.getBlockNumber()
    await assertRecipientsNonExempt({
      client: feed.stateClient(),
      curve: getAddress(params.handoff.curve),
      recipients: preparedBuyers.map((buyer) => buyer.recipient),
      blockNumber: firstHead,
    })
    await assertBuyerGasHeadroom(params.client, preparedBuyers, params.handoff)
    await checkpoint()
    const taxHead = await waitForAllZeroTaxes({
      feed,
      curve: getAddress(params.handoff.curve),
      recipients: preparedBuyers.map((buyer) => buyer.recipient),
      launchTimestamp: BigInt(params.handoff.launchBlockTimestamp),
      liveWindowSeconds: BigInt(params.handoff.snipeTaxSeconds),
      ...(params.config.taxWaitOverrideSeconds === undefined
        ? {}
        : { taxWaitOverrideSeconds: params.config.taxWaitOverrideSeconds }),
    })
    artifact.result = {
      status: 'blocked',
      dispatchMode: preparedBuyers.length <= 4 ? 'synchronized_batch' : 'serialized_fallback',
      taxReleaseHead: taxHead.blockNumber.toString(),
      taxSource: feed.mode,
      buyers: results,
      totalInputWei: totalInputWei.toString(),
    }
    let batchReason: string | undefined
    let batchFailure: ClassifiedFailure | undefined
    if (preparedBuyers.length <= 4) {
      const snapshot = await captureCurveSnapshot({
        client: feed.stateClient(),
        handoff: params.handoff,
        buyers: preparedBuyers,
        blockNumber: taxHead.blockNumber,
        taxBpsByRecipient: taxHead.taxBpsByRecipient,
      })
      const proof = proveBuyerBatch(snapshot, toBatchInputs(preparedBuyers))
      if (proof.safe) {
        const plans = makeBatchPlans(preparedBuyers, proof, snapshot)
        const attempt = await simulateBatchPlans(
          feed.stateClient(),
          plans,
          getAddress(params.handoff.curve),
          snapshot.blockNumber,
        )
        if (attempt.ok) {
          const simulatedPlans = attempt.plans
          if (!params.confirmLive) {
            for (const plan of simulatedPlans) {
              const index = results.findIndex((entry) => entry.id === plan.buyer.id)
              results[index] = simulatedResult(plan)
            }
            const simulated: CoordinatorRunResult = {
              status: 'completed',
              dispatchMode: 'synchronized_batch',
              taxReleaseHead: taxHead.blockNumber.toString(),
              taxSource: feed.mode,
              buyers: results,
              totalInputWei: totalInputWei.toString(),
            }
            artifact.result = simulated
            await checkpoint()
            return simulated
          }
          const finalSnapshotAt = Date.now()
          if (finalSnapshotAt - snapshot.capturedAtMs <= params.config.quoteFreshnessSeconds * 1000) {
            const result = await dispatchSynchronizedBatch({
              client: params.client,
              handoff: params.handoff,
              plans: simulatedPlans,
              walletClients: params.walletClients,
              results,
              artifact,
              checkpoint,
              taxHead,
              taxSource: feed.mode,
              totalInputWei: totalInputWei.toString(),
            })
            return result
          }
          batchReason = 'Batch plan exceeded quoteFreshnessSeconds before dispatch'
          batchFailure = { failureClass: 'plan_expired', message: batchReason }
        } else {
          batchFailure = attempt.failure
          batchReason = attempt.failure.message
          const replanned = await tryImmediateReplan({
            client: feed.stateClient(),
            handoff: params.handoff,
            buyers: preparedBuyers,
            config: params.config,
          })
          if (replanned) {
            if (!params.confirmLive) {
              for (const plan of replanned.plans) {
                const index = results.findIndex((entry) => entry.id === plan.buyer.id)
                results[index] = simulatedResult(plan)
              }
              const simulated: CoordinatorRunResult = {
                status: 'completed',
                dispatchMode: 'synchronized_batch',
                taxReleaseHead: replanned.snapshot.blockNumber.toString(),
                taxSource: feed.mode,
                buyers: results,
                totalInputWei: totalInputWei.toString(),
              }
              artifact.result = simulated
              await checkpoint()
              return simulated
            }
          const result = await dispatchSynchronizedBatch({
              client: params.client,
              handoff: params.handoff,
              plans: replanned.plans,
              walletClients: params.walletClients,
              results,
              artifact,
              checkpoint,
              taxHead: {
                blockNumber: replanned.snapshot.blockNumber,
                taxBpsByRecipient: replanned.snapshot.taxBpsByRecipient,
              },
              taxSource: feed.mode,
              totalInputWei: totalInputWei.toString(),
            })
            return result
          }
          batchReason = `${batchReason}; immediate replan failed`
        }
      } else {
        batchReason = proof.orders.flatMap((order) => order.violations).slice(0, 4).join('; ')
        batchFailure = { failureClass: 'phase_blocking', message: batchReason }
      }
    } else {
      batchReason = 'More than four buyers require serialized fallback'
      batchFailure = { failureClass: 'local_validation', message: batchReason }
    }

    return await runSerializedFallback({
      client: feed.stateClient(),
      handoff: params.handoff,
      config: params.config,
      buyers: preparedBuyers,
      walletClients: params.walletClients,
      confirmLive: params.confirmLive,
      results,
      artifact,
      checkpoint,
      taxHead,
      taxSource: feed.mode,
      totalInputWei: totalInputWei.toString(),
      reason: batchReason ?? 'Batch safety could not be established',
      ...(batchFailure === undefined ? {} : { reasonFailure: batchFailure }),
    })
  } catch (error) {
    const failure = classifyFailure(error)
    const message = failure.message
    for (const result of results) {
      if (result.status === 'prepared') {
        result.status = 'skipped'
        result.error = message
        result.failureClass = failure.failureClass
        if (failure.contractError !== undefined) result.contractError = failure.contractError
        if (failure.revertData !== undefined) result.revertData = failure.revertData
      }
    }
    const blocked: CoordinatorRunResult = {
      status: 'blocked',
      taxSource: feed.mode,
      buyers: results,
      totalInputWei: totalInputWei.toString(),
      error: message,
      failureClass: failure.failureClass,
      ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
      ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
    }
    artifact.result = blocked
    await checkpoint()
    return blocked
  } finally {
    if (!params.headFeed) feed.stop()
  }
}

function assertSecondaryRecipientsDisjoint(
  buyers: readonly ResolvedBuyer[],
  handoff: VerifiedLaunchHandoff,
): void {
  const automatic = new Set([
    getAddress(handoff.deployer).toLowerCase(),
    getAddress(handoff.creatorFeeRecipient).toLowerCase(),
    getAddress(handoff.creatorBuyRecipient).toLowerCase(),
  ])
  for (const buyer of buyers) {
    if (automatic.has(buyer.recipient.toLowerCase())) {
      throw new Error(`Buyer ${buyer.id} recipient overlaps an automatic launch exemption`)
    }
  }
}

function assertPreparedBuyersMatchConfig(
  buyers: readonly ResolvedBuyer[],
  config: CoordinatorConfig,
): void {
  const preparedById = new Map(buyers.map((buyer) => [buyer.id, buyer]))
  for (const configured of config.buyers) {
    const prepared = preparedById.get(configured.id)
    if (!prepared) throw new Error(`Prepared buyer ${configured.id} is missing`)
    const expectedRecipient = configured.recipient === 'self'
      ? getAddress(prepared.signer)
      : getAddress(configured.recipient)
    if (getAddress(prepared.account.address) !== getAddress(prepared.signer)
        || getAddress(prepared.recipient) !== expectedRecipient
        || prepared.amountWei !== BigInt(configured.amountWei)
        || prepared.slippageBps !== configured.slippageBps) {
      throw new Error(`Prepared buyer ${configured.id} differs from coordinator configuration`)
    }
  }
  if (preparedById.size !== config.buyers.length) {
    throw new Error('Prepared buyer set contains an unconfigured wallet')
  }
}

function assertPreparedCalldataMatches(
  expected: readonly PreparedBuyer[],
  prepared: readonly PreparedBuyer[],
): void {
  const byId = new Map(prepared.map((buyer) => [buyer.id, buyer]))
  if (byId.size !== expected.length) throw new Error('Prepared buyer calldata set is duplicated or incomplete')
  for (const buyer of expected) {
    if (byId.get(buyer.id)?.calldataTemplate !== buyer.calldataTemplate) {
      throw new Error(`Prepared calldata for ${buyer.id} differs from its validated recipient and amount`)
    }
    const candidate = byId.get(buyer.id)
    if (!candidate
        || getAddress(candidate.account.address) !== getAddress(buyer.account.address)
        || getAddress(candidate.signer) !== getAddress(buyer.signer)
        || getAddress(candidate.recipient) !== getAddress(buyer.recipient)
        || candidate.amountWei !== buyer.amountWei
        || candidate.slippageBps !== buyer.slippageBps) {
      throw new Error(`Prepared buyer identity for ${buyer.id} differs from its configured EOA`)
    }
  }
}

export async function assertCoordinatorAttemptReusable(
  path: string,
  handoff: Pick<VerifiedLaunchHandoff, 'launchTransaction'>,
): Promise<void> {
  const prior = await readJson(path)
  if (typeof prior !== 'object' || prior === null || !('result' in prior)) return
  const record = prior as {
    handoff?: { launchTransaction?: unknown }
    confirmLive?: unknown
    result?: {
      status?: unknown
      submissionStarted?: unknown
      buyers?: Array<{ status?: unknown; transaction?: unknown }>
    }
  }
  if (record.handoff?.launchTransaction !== undefined
      && record.handoff.launchTransaction !== handoff.launchTransaction) {
    throw new Error('Coordinator artifact belongs to a different launch handoff')
  }
  const attemptedStatuses = new Set(['confirmed', 'failed', 'ambiguous'])
  const hasKnownAttempt = record.result?.buyers?.some((buyer) =>
    typeof buyer.transaction === 'string'
    || (typeof buyer.status === 'string' && attemptedStatuses.has(buyer.status)))
  const legacyPreparedAttempt = record.result?.submissionStarted === undefined
    && record.confirmLive !== false
    && record.result?.buyers?.some((buyer) => buyer.status === 'prepared')
  if (record.result?.submissionStarted === true
      || record.result?.status === 'ambiguous'
      || hasKnownAttempt
      || legacyPreparedAttempt) {
    throw new Error('Coordinator artifact records an ambiguous submission boundary; reconcile every buyer on chain before retrying')
  }
}

async function assertBuyerGasHeadroom(
  client: PublicClient,
  buyers: readonly PreparedBuyer[],
  handoff: VerifiedLaunchHandoff,
): Promise<void> {
  const curve = getAddress(handoff.curve)
  const blockNumber = await client.getBlockNumber()
  const gasPrice = await client.getGasPrice()
  const checks = await Promise.all(buyers.map(async (buyer) => {
    const [gas, balance] = await Promise.all([
      client.estimateGas({
        account: buyer.signer,
        to: curve,
        data: buyer.calldataTemplate,
        value: buyer.amountWei,
        blockNumber,
      }),
      client.getBalance({ address: buyer.signer, blockNumber }),
    ])
    return { buyer, gas, balance }
  }))
  for (const check of checks) {
    if (check.balance < check.buyer.amountWei + check.gas * gasPrice) {
      throw new Error(`Buyer ${check.buyer.id} balance does not cover ETH input and gas headroom`)
    }
  }
}

async function captureCurveSnapshot(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  buyers: readonly PreparedBuyer[]
  blockNumber: bigint
  taxBpsByRecipient?: ReadonlyMap<Address, bigint>
}): Promise<CurveSnapshot> {
  const capturedAtMs = Date.now()
  const { client, handoff, buyers, blockNumber } = params
  const curve = getAddress(handoff.curve)
  const taxRead = params.taxBpsByRecipient === undefined
    ? readTaxesAtHead({ client, curve, recipients: buyers.map((buyer) => buyer.recipient), blockNumber })
    : Promise.resolve(params.taxBpsByRecipient)
  const [state, taxBpsByRecipient] = await Promise.all([
    Promise.all([
      client.readContract({ address: curve, abi: curveAbi, functionName: 'getReserves', blockNumber }),
      client.readContract({ address: curve, abi: curveAbi, functionName: 'sellableTokens', blockNumber }),
      client.readContract({ address: curve, abi: curveAbi, functionName: 'feeBps', blockNumber }),
      client.readContract({ address: curve, abi: curveAbi, functionName: 'creatorTaxBps', blockNumber }),
      client.readContract({ address: curve, abi: curveAbi, functionName: 'readyToGraduate', blockNumber }),
      client.readContract({ address: curve, abi: curveAbi, functionName: 'graduated', blockNumber }),
    ]),
    taxRead,
    assertCurrentLaunchState(client, handoff, blockNumber),
    assertRecipientsNonExempt({
      client,
      curve,
      recipients: buyers.map((buyer) => buyer.recipient),
      blockNumber,
    }),
  ]).then(([curveState, taxes]) => [curveState, taxes] as const)
  const [reserves, sellableTokens, feeBps, creatorTaxBps, readyToGraduate, graduated] = state
  const [quoteReserve, tokenReserve] = reserves
  if (readyToGraduate || graduated || sellableTokens <= 0n) {
    throw new Error('Curve is not safely executable in phase 0')
  }
  if (feeBps < 0n || creatorTaxBps !== BigInt(handoff.creatorTaxBps)) {
    throw new Error('Curve fee or creator-tax identity is invalid')
  }
  if ([...taxBpsByRecipient.values()].some((tax) => tax !== 0n)) {
    throw new Error('A buyer tax changed after the zero-tax release observation')
  }
  return {
    blockNumber,
    capturedAtMs,
    quoteReserve,
    tokenReserve,
    sellableTokens,
    feeBps,
    creatorTaxBps,
    taxBpsByRecipient,
  }
}

function toBatchInputs(buyers: readonly PreparedBuyer[]): BatchBuyerInput[] {
  return buyers.map((buyer) => ({
    id: buyer.id,
    amountWei: buyer.amountWei,
    slippageBps: buyer.slippageBps,
  }))
}

function makeBatchPlans(
  buyers: readonly PreparedBuyer[],
  proof: ReturnType<typeof proveBuyerBatch>,
  snapshot: CurveSnapshot,
): BuyerPlan[] {
  return buyers.map((buyer) => {
    const worstOutput = proof.worstOutputByBuyer[buyer.id]
    if (worstOutput === undefined) throw new Error(`Batch proof omitted buyer ${buyer.id}`)
    const minimumOutput = minimumOutputForBps(worstOutput, buyer.slippageBps)
    return {
      buyer,
      quote: {
        requestedInput: buyer.amountWei,
        actualInput: buyer.amountWei,
        tokensOut: worstOutput,
        refund: 0n,
        baseFee: buyer.amountWei * snapshot.feeBps / 10_000n,
        creatorTax: buyer.amountWei * snapshot.creatorTaxBps / 10_000n,
        snipeTax: 0n,
        clamped: false,
      },
      minimumOutput,
      data: replaceMinimumOutput(buyer.calldataTemplate, minimumOutput),
      feeBps: snapshot.feeBps,
      creatorTaxBps: snapshot.creatorTaxBps,
    }
  })
}

function replaceMinimumOutput(template: Hex, minimumOutput: bigint): Hex {
  if (minimumOutput <= 0n) throw new Error('Buyer minimum output must be positive')
  const start = 2 + 8 + 64
  const replacement = minimumOutput.toString(16).padStart(64, '0')
  return `${template.slice(0, start)}${replacement}${template.slice(start + 64)}` as Hex
}

/** Start every independent operation in this turn and preserve each result. */
export function invokeConcurrentOperations<T>(
  operations: readonly (() => Promise<T>)[],
): Promise<PromiseSettledResult<T>[]> {
  const pending = operations.map((operation) => {
    try {
      return operation()
    } catch (error) {
      return Promise.reject(error)
    }
  })
  return Promise.allSettled(pending)
}

async function simulateBatchPlans(
  client: PublicClient,
  plans: readonly BuyerPlan[],
  curve: Address,
  blockNumber: bigint,
): Promise<{ ok: true; plans: BuyerPlan[] } | { ok: false; failure: ClassifiedFailure }> {
  const outcomes = await Promise.allSettled(plans.map(async (plan) => {
    const [gasEstimate] = await Promise.all([
      client.estimateGas({
        account: plan.buyer.signer,
        to: curve,
        data: plan.data,
        value: plan.buyer.amountWei,
        blockNumber,
      }),
      client.call({
        account: plan.buyer.signer,
        to: curve,
        data: plan.data,
        value: plan.buyer.amountWei,
        blockNumber,
      }),
    ])
    return { ...plan, gasEstimate }
  }))
  const failure = outcomes.find((outcome) => outcome.status === 'rejected')
  if (failure?.status === 'rejected') {
    return { ok: false, failure: classifyFailure(failure.reason) }
  }
  return {
    ok: true,
    plans: outcomes.flatMap((outcome) => outcome.status === 'fulfilled' ? [outcome.value] : []),
  }
}

async function tryImmediateReplan(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  buyers: readonly PreparedBuyer[]
  config: CoordinatorConfig
}): Promise<{ snapshot: CurveSnapshot; plans: BuyerPlan[] } | undefined> {
  const blockNumber = await params.client.getBlockNumber()
  const snapshot = await captureCurveSnapshot({
    client: params.client,
    handoff: params.handoff,
    buyers: params.buyers,
    blockNumber,
  })
  const proof = proveBuyerBatch(snapshot, toBatchInputs(params.buyers))
  if (!proof.safe) return undefined
  const planned = makeBatchPlans(params.buyers, proof, snapshot)
  const simulated = await simulateBatchPlans(
    params.client,
    planned,
    getAddress(params.handoff.curve),
    snapshot.blockNumber,
  )
  if (!simulated.ok) return undefined
  if (Date.now() - snapshot.capturedAtMs > params.config.quoteFreshnessSeconds * 1000) return undefined
  return { snapshot, plans: simulated.plans }
}

async function dispatchSynchronizedBatch(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  plans: readonly BuyerPlan[]
  walletClients: ReadonlyMap<string, WalletClient>
  results: BuyerExecutionResult[]
  artifact: { handoff: VerifiedLaunchHandoff; config: CoordinatorConfig; result: CoordinatorRunResult }
  checkpoint: () => Promise<void>
  taxHead: TaxHeadResult
  taxSource: 'wss' | 'http'
  totalInputWei: string
}): Promise<CoordinatorRunResult> {
  const baseResult: CoordinatorRunResult = {
    status: 'ambiguous',
    dispatchMode: 'synchronized_batch',
    taxReleaseHead: params.taxHead.blockNumber.toString(),
    taxSource: params.taxSource,
    buyers: params.results,
    totalInputWei: params.totalInputWei,
    submissionStarted: true,
  }
  params.artifact.result = baseResult

  for (const plan of params.plans) {
    const wallet = params.walletClients.get(plan.buyer.id)
    if (!wallet) throw new Error(`Prepared wallet client missing for ${plan.buyer.id}`)
    if (plan.gasEstimate === undefined) throw new Error(`Final gas estimate missing for ${plan.buyer.id}`)
  }
  // Persist a crash-safe ambiguity boundary before the first wallet send is
  // invoked. If the process dies inside sendTransaction before a hash is
  // returned, a restart cannot mistake the last pre-tax checkpoint for proof
  // that no capital transaction was attempted.
  await params.checkpoint()
  const settlementTasks: Promise<void>[] = []
  const checkpointTasks: Promise<void>[] = []
  const checkpointFailures: string[] = []
  const addCheckpoint = (): void => {
    const pending = params.checkpoint().catch((error: unknown) => {
      checkpointFailures.push(classifyFailure(error).message)
    })
    checkpointTasks.push(pending)
  }
  const settleHash = async (plan: BuyerPlan, hash: Hex): Promise<void> => {
    const resultIndex = params.results.findIndex((entry) => entry.id === plan.buyer.id)
    try {
      const receipt = await params.client.waitForTransactionReceipt({ hash })
      params.results[resultIndex] = settleBuyerReceipt({
        plan,
        hash,
        receipt,
        curve: getAddress(params.handoff.curve),
      })
    } catch (error) {
      const failure = classifyFailure(error)
      params.results[resultIndex] = {
        ...simulatedResult(plan),
        status: 'ambiguous',
        transaction: hash,
        failureClass: 'receipt_failure',
        underlyingFailureClass: failure.failureClass,
        ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
        ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
        error: `Known hash receipt requires manual reconciliation: ${failure.message}`,
      }
    }
    addCheckpoint()
  }

  // Invoke every independent EOA send before awaiting any result. Each
  // returned hash starts receipt settlement immediately while sibling sends
  // remain in flight.
  const submissions = params.plans.map((plan) => (): Promise<Hex | undefined> => {
    const wallet = params.walletClients.get(plan.buyer.id)
    if (!wallet || plan.gasEstimate === undefined) return Promise.reject(
      new Error(`Prepared send inputs missing for ${plan.buyer.id}`),
    )
    let operation: Promise<Hex>
    try {
      operation = wallet.sendTransaction({
        account: plan.buyer.account,
        to: getAddress(params.handoff.curve),
        data: plan.data,
        value: plan.buyer.amountWei,
        gas: plan.gasEstimate,
        chain: ROBINHOOD_CHAIN,
      })
    } catch (error) {
      operation = Promise.reject(error)
    }
    return operation.then((hash) => {
      const resultIndex = params.results.findIndex((entry) => entry.id === plan.buyer.id)
      params.results[resultIndex] = {
        ...simulatedResult(plan),
        status: 'prepared',
        transaction: hash,
      }
      settlementTasks.push(settleHash(plan, hash))
      addCheckpoint()
      return hash
    }, (error: unknown) => {
      const failure = classifyFailure(error)
      const resultIndex = params.results.findIndex((entry) => entry.id === plan.buyer.id)
      params.results[resultIndex] = {
        ...simulatedResult(plan),
        status: 'ambiguous',
        failureClass: 'broadcast_uncertainty',
        underlyingFailureClass: failure.failureClass,
        ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
        ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
        error: failure.message,
      }
      addCheckpoint()
      return undefined
    })
  })
  const sent = await invokeConcurrentOperations(submissions)
  const sendAmbiguity = sent.some((outcome) => outcome.status === 'rejected'
    || (outcome.status === 'fulfilled' && outcome.value === undefined))
  baseResult.status = sendAmbiguity ? 'ambiguous' : 'partial'
  const settlements = await Promise.allSettled(settlementTasks)
  await Promise.all(checkpointTasks)
  const receiptUnknown = settlements.some((outcome) => outcome.status === 'rejected')
    || params.results.some((entry) => entry.status === 'ambiguous')
  const anyFailed = params.results.some((entry) => entry.status === 'failed')
  const checkpointFailed = checkpointFailures.length > 0
  const finalStatus = sendAmbiguity || receiptUnknown || checkpointFailed
    ? 'ambiguous'
    : anyFailed
      ? 'partial'
      : 'completed'
  const finalResult: CoordinatorRunResult = {
    ...baseResult,
    status: finalStatus,
    buyers: params.results,
    ...(checkpointFailed ? {
      failureClass: 'local_validation' as const,
      error: `Buyer results require manual reconciliation because JSON checkpointing failed: ${checkpointFailures[0]}`,
    } : {}),
  }
  params.artifact.result = finalResult
  try {
    await params.checkpoint()
  } catch (error) {
    const failure = classifyFailure(error)
    finalResult.status = 'ambiguous'
    finalResult.failureClass = 'local_validation'
    finalResult.error = `Buyer results require manual reconciliation because JSON checkpointing failed: ${failure.message}`
  }
  return finalResult
}

export function settleBuyerReceipt(params: {
  plan: BuyerPlan
  hash: Hex
  receipt: Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  curve: Address
}): BuyerExecutionResult {
  const { plan, hash, receipt } = params
  const base = {
    ...simulatedResult(plan),
    receipt: {
      transactionHash: receipt.transactionHash,
      blockNumber: receipt.blockNumber.toString(),
      status: receipt.status,
    },
  }
  if (receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) {
    return {
      ...base,
      status: 'ambiguous',
      transaction: hash,
      receiptHash: receipt.transactionHash,
      failureClass: 'receipt_failure',
      error: 'Receipt hash differs from returned transaction hash',
    }
  }
  if (receipt.status !== 'success') {
    return {
      ...base,
      status: 'failed',
      transaction: hash,
      receiptHash: receipt.transactionHash,
      failureClass: 'receipt_failure',
      error: 'Buyer receipt failed on chain',
    }
  }
  const events = decodeBuyReceipt(receipt.logs, params.curve)
  const matching = events.buys.filter((event) => event.buyer === plan.buyer.signer && event.recipient === plan.buyer.recipient)
  if (events.buys.length !== 1 || matching.length !== 1) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Receipt lacks one matching CurveBuy event' }
  }
  const buy = matching[0]
  if (!buy) return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'CurveBuy decode failed' }
  const refund = events.refunds.get(buy.buyer) ?? 0n
  if ([...events.refunds.keys()].some((recipient) => recipient !== buy.buyer)) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Receipt contains an orphan buyer refund' }
  }
  if (buy.quoteIn + refund !== plan.buyer.amountWei) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Buyer-keyed refund does not reconcile with requested input' }
  }
  if (buy.tokensOut <= 0n
      || buy.quoteIn * plan.minimumOutput > plan.buyer.amountWei * buy.tokensOut) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Actual fill is below the configured Pons price bound' }
  }
  const snipeTax = events.snipeTax.get(plan.buyer.recipient) ?? 0n
  if ([...events.snipeTax.keys()].some((recipient) => recipient !== plan.buyer.recipient)) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Snipe tax was charged to an unexpected recipient' }
  }
  if (snipeTax !== 0n) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'Successful buyer result has nonzero actual snipe tax' }
  }
  const baseFee = buy.quoteIn * plan.feeBps / 10_000n
  const creatorTax = buy.quoteIn * plan.creatorTaxBps / 10_000n
  if (buy.fee !== baseFee || buy.tax !== creatorTax) {
    return { ...base, status: 'failed', transaction: hash, receiptHash: receipt.transactionHash, failureClass: 'receipt_failure', error: 'CurveBuy fee or creator tax differs from Pons integer math' }
  }
  return {
    ...base,
    status: 'confirmed',
    transaction: hash,
    receiptHash: receipt.transactionHash,
    actualInputWei: buy.quoteIn.toString(),
    tokensReceived: buy.tokensOut.toString(),
    refundWei: refund.toString(),
    baseFeeWei: baseFee.toString(),
    creatorTaxWei: creatorTax.toString(),
    snipeTaxWei: snipeTax.toString(),
  }
}

async function runSerializedFallback(params: {
  client: PublicClient
  handoff: VerifiedLaunchHandoff
  config: CoordinatorConfig
  buyers: readonly PreparedBuyer[]
  walletClients: ReadonlyMap<string, WalletClient>
  confirmLive: boolean
  results: BuyerExecutionResult[]
  artifact: { handoff: VerifiedLaunchHandoff; config: CoordinatorConfig; result: CoordinatorRunResult }
  checkpoint: () => Promise<void>
  taxHead: TaxHeadResult
  taxSource: 'wss' | 'http'
  totalInputWei: string
  reason: string
  reasonFailure?: ClassifiedFailure
}): Promise<CoordinatorRunResult> {
  const result: CoordinatorRunResult = {
    status: 'blocked',
    dispatchMode: 'serialized_fallback',
    taxReleaseHead: params.taxHead.blockNumber.toString(),
    taxSource: params.taxSource,
    buyers: params.results,
    totalInputWei: params.totalInputWei,
    submissionStarted: false,
    error: params.reason,
    ...(params.reasonFailure === undefined ? {} : {
      failureClass: params.reasonFailure.failureClass,
      ...(params.reasonFailure.contractError === undefined ? {} : { contractError: params.reasonFailure.contractError }),
      ...(params.reasonFailure.revertData === undefined ? {} : { revertData: params.reasonFailure.revertData }),
    }),
  }
  params.artifact.result = result
  await params.checkpoint()
  for (const buyer of params.buyers) {
    const index = params.results.findIndex((entry) => entry.id === buyer.id)
    try {
      const blockNumber = await params.client.getBlockNumber()
      const snapshot = await captureCurveSnapshot({
        client: params.client,
        handoff: params.handoff,
        buyers: [buyer],
        blockNumber,
      })
      const quote = quotePonsBuy(buyer.amountWei, {
        quoteReserve: snapshot.quoteReserve,
        tokenReserve: snapshot.tokenReserve,
        sellableTokens: snapshot.sellableTokens,
        feeBps: snapshot.feeBps,
        creatorTaxBps: snapshot.creatorTaxBps,
        snipeTaxBps: 0n,
      })
      if (quote.clamped || quote.actualInput !== quote.requestedInput || quote.refund !== 0n
          || quote.tokensOut >= snapshot.sellableTokens) {
        params.results[index] = {
          ...params.results[index]!,
          status: 'skipped',
          error: 'Serialized fallback would clamp, refund, or reach the graduation allocation',
        }
        result.status = 'partial'
        await params.checkpoint()
        break
      }
      const minimumOutput = minimumOutputForBps(quote.tokensOut, buyer.slippageBps)
      const data = replaceMinimumOutput(buyer.calldataTemplate, minimumOutput)
      const [gasEstimate] = await Promise.all([
        params.client.estimateGas({ account: buyer.signer, to: getAddress(params.handoff.curve), data, value: buyer.amountWei, blockNumber }),
        params.client.call({ account: buyer.signer, to: getAddress(params.handoff.curve), data, value: buyer.amountWei, blockNumber }),
      ])
      if (!params.confirmLive) {
        params.results[index] = {
          ...params.results[index]!,
          status: 'simulated',
          expectedAmountOut: quote.tokensOut.toString(),
          minimumOutput: minimumOutput.toString(),
          gasEstimate: gasEstimate.toString(),
        }
        await params.checkpoint()
        continue
      }
      const wallet = params.walletClients.get(buyer.id)
      if (!wallet) throw new Error(`Prepared wallet client missing for ${buyer.id}`)
      await params.client.getGasPrice().then(async (gasPrice) => {
        const balance = await params.client.getBalance({ address: buyer.signer })
        if (balance < buyer.amountWei + gasEstimate * gasPrice) {
          throw new Error(`Buyer ${buyer.id} balance no longer covers input and gas`)
        }
      })
      result.submissionStarted = true
      const preSendStatus = result.status
      const preSendError = result.error
      result.status = 'ambiguous'
      result.error = `Buyer ${buyer.id} submission is starting; reconcile this buyer if the process exits before a hash is checkpointed`
      params.artifact.result = result
      await params.checkpoint()
      let hash: Hex
      try {
        hash = await wallet.sendTransaction({
          account: buyer.account,
          to: getAddress(params.handoff.curve),
          data,
          value: buyer.amountWei,
          gas: gasEstimate,
          chain: ROBINHOOD_CHAIN,
        })
      } catch (error) {
        const failure = classifyFailure(error)
        params.results[index] = {
          ...params.results[index]!,
          status: 'ambiguous',
          failureClass: 'broadcast_uncertainty',
          underlyingFailureClass: failure.failureClass,
          ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
          ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
          error: failure.message,
        }
        result.status = 'ambiguous'
        result.error = `Buyer ${buyer.id} send outcome is ambiguous: ${failure.message}`
        await params.checkpoint()
        break
      }
      result.status = preSendStatus
      if (preSendError === undefined) delete result.error
      else result.error = preSendError
      params.results[index] = {
        ...params.results[index]!,
        status: 'prepared',
        transaction: hash,
        expectedAmountOut: quote.tokensOut.toString(),
        minimumOutput: minimumOutput.toString(),
        gasEstimate: gasEstimate.toString(),
      }
      try {
        await params.checkpoint()
      } catch (error) {
        const failure = classifyFailure(error)
        params.results[index] = {
          ...params.results[index]!,
          status: 'ambiguous',
          transaction: hash,
          failureClass: 'local_validation',
          underlyingFailureClass: failure.failureClass,
          error: `Known buyer hash could not be checkpointed; reconcile manually: ${failure.message}`,
        }
        result.status = 'ambiguous'
        const checkpointMessage = params.results[index]?.error
        if (checkpointMessage === undefined) delete result.error
        else result.error = checkpointMessage
        break
      }
      try {
        const receipt = await params.client.waitForTransactionReceipt({ hash })
        params.results[index] = settleBuyerReceipt({
          plan: {
            buyer,
            quote,
            minimumOutput,
            data,
            gasEstimate,
            feeBps: snapshot.feeBps,
            creatorTaxBps: snapshot.creatorTaxBps,
          },
          hash,
          receipt,
          curve: getAddress(params.handoff.curve),
        })
      } catch (error) {
        const failure = classifyFailure(error)
        params.results[index] = {
          ...params.results[index]!, status: 'ambiguous', transaction: hash,
          failureClass: 'receipt_failure',
          underlyingFailureClass: failure.failureClass,
          ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
          ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
          error: `Known hash receipt requires manual reconciliation: ${failure.message}`,
        }
        result.status = 'ambiguous'
        await params.checkpoint()
        break
      }
      try {
        await params.checkpoint()
      } catch (error) {
        const failure = classifyFailure(error)
        result.status = 'ambiguous'
        result.failureClass = 'local_validation'
        result.error = `Confirmed buyer result could not be checkpointed: ${failure.message}`
        break
      }
      if (params.results[index]?.status !== 'confirmed') {
        result.status = 'partial'
        break
      }
    } catch (error) {
      const failure = classifyFailure(error)
      params.results[index] = {
        ...params.results[index]!,
        status: 'skipped',
        failureClass: failure.failureClass,
        ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
        ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
        error: failure.message,
      }
      result.status = 'partial'
      await params.checkpoint()
      break
    }
  }
  if (result.status === 'blocked') {
    result.status = params.results.every((buyer) => buyer.status === 'confirmed' || buyer.status === 'simulated')
      ? 'completed'
      : params.results.some((buyer) => buyer.status !== 'prepared') ? 'partial' : 'blocked'
  }
  result.buyers = params.results
  params.artifact.result = result
  await params.checkpoint()
  return result
}

function simulatedResult(plan: BuyerPlan): BuyerExecutionResult {
  return {
    id: plan.buyer.id,
    status: 'simulated',
    signer: plan.buyer.signer,
    recipient: plan.buyer.recipient,
    requestedInputWei: plan.buyer.amountWei.toString(),
    expectedAmountOut: plan.quote.tokensOut.toString(),
    minimumOutput: plan.minimumOutput.toString(),
    ...(plan.gasEstimate === undefined ? {} : { gasEstimate: plan.gasEstimate.toString() }),
  }
}

function decodeBuyReceipt(
  logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[],
  curve: Address,
): { buys: Array<{ buyer: Address; recipient: Address; quoteIn: bigint; tokensOut: bigint; fee: bigint; tax: bigint }>; refunds: Map<Address, bigint>; snipeTax: Map<Address, bigint> } {
  const buys: Array<{ buyer: Address; recipient: Address; quoteIn: bigint; tokensOut: bigint; fee: bigint; tax: bigint }> = []
  const refunds = new Map<Address, bigint>()
  const snipeTax = new Map<Address, bigint>()
  for (const log of logs) {
    if (log.address.toLowerCase() !== curve.toLowerCase()) continue
    const topic = log.topics[0]?.toLowerCase()
    if (topic !== CURVE_BUY_TOPIC.toLowerCase()
        && topic !== CURVE_REFUND_TOPIC.toLowerCase()
        && topic !== SNIPE_TAX_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: curveAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName === 'CurveBuy') {
        buys.push({
          buyer: getAddress(decoded.args.buyer), recipient: getAddress(decoded.args.recipient),
          quoteIn: decoded.args.quoteIn, tokensOut: decoded.args.tokensOut,
          fee: decoded.args.fee, tax: decoded.args.tax,
        })
      } else if (decoded.eventName === 'CurveBuyRefunded') {
        const buyer = getAddress(decoded.args.buyer)
        if (refunds.has(buyer)) throw new Error('Duplicate buyer refund event')
        refunds.set(buyer, decoded.args.refund)
      } else if (decoded.eventName === 'SnipeTaxCharged') {
        const recipient = getAddress(decoded.args.recipient)
        snipeTax.set(recipient, (snipeTax.get(recipient) ?? 0n) + decoded.args.amount)
      } else {
        throw new Error('Known curve receipt event topic did not decode to a supported event')
      }
    } catch (error) {
      if (error instanceof Error && (error.message === 'Duplicate buyer refund event'
          || error.message === 'Known curve receipt event topic did not decode to a supported event')) throw error
      throw new Error('Curve receipt contains malformed known event data')
    }
  }
  return { buys, refunds, snipeTax }
}
