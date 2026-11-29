import {
  createWalletClient,
  decodeEventLog,
  decodeFunctionData,
  encodeFunctionData,
  getAddress,
  http,
  keccak256,
  parseAbiParameters,
  decodeAbiParameters,
  stringToHex,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from 'viem'
import type { LocalAccount } from 'viem/accounts'

import { minimumOutputForBps } from './curve-math.js'
import { classifyFailure } from './errors.js'
import { readJson, writeJson } from './io.js'
import { validatePreuploadedLogo } from './metadata.js'
import {
  curveAbi,
  erc20Abi,
  factoryAbi,
  launchAndBuyAbi,
  tokenInfoAbi,
} from './pons-abi.js'
import {
  assertPonsRuntime,
  validateLaunchPreflight,
  type LaunchPreflight,
  type ResolvedBuyer,
} from './preflight.js'
import {
  launchConfigId,
  NATIVE_PAIR_TOKEN,
  PONS_V2_FACTORY,
  PONS_V2_LAUNCH_AND_BUY,
  ROBINHOOD_CHAIN,
  ROBINHOOD_CHAIN_ID,
  rpcUrl,
  type CoordinatorConfig,
  type LaunchConfig,
} from './network.js'
import { HeadFeed } from './tax-gate.js'
import { signerAccountForAlias } from './signers.js'
import { parseVerifiedLaunchHandoff, type VerifiedLaunchHandoff } from './handoff.js'

const TOKEN_PARAM_FIELDS = [
  'name', 'symbol', 'logo', 'description', 'socials', 'creatorFeeRecipient',
  'creatorTaxBps', 'buybackEnabled', 'expectedEconomics', 'salt',
] as const
const TOKEN_LAUNCHED_TOPIC = keccak256(stringToHex(
  'TokenLaunched(address,address,address,address,uint256,uint256)',
))
const CURVE_BUY_TOPIC = keccak256(stringToHex(
  'CurveBuy(address,address,uint256,uint256,uint256,uint256)',
))
const CURVE_REFUND_TOPIC = keccak256(stringToHex('CurveBuyRefunded(address,uint256)'))
const SNIPE_TAX_TOPIC = keccak256(stringToHex('SnipeTaxCharged(address,uint256)'))

type TokenParams = {
  name: string
  symbol: string
  logo: string
  description: string
  socials: {
    twitter: string
    telegram: string
    discord: string
    website: string
    farcaster: string
  }
  creatorFeeRecipient: Address
  creatorTaxBps: number
  buybackEnabled: boolean
  expectedEconomics: Hex
  salt: Hex
}

export type LaunchExecutionResult = {
  status: 'simulated' | 'confirmed'
  token?: Address
  curve?: Address
  hash?: Hex
  gasEstimate: bigint
  preflight: LaunchPreflight
  transaction: { to: Address; data: Hex; value: bigint }
  probeTokensOut: bigint
  configuredMinimumOutput: bigint
  receipt?: Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  handoff?: VerifiedLaunchHandoff
  headFeed?: HeadFeed
  preparedBuyers: PreparedBuyer[]
}

export type PreparedBuyer = ResolvedBuyer & { calldataTemplate: Hex }

export async function prepareBuyerWallets(params: {
  client: PublicClient
  config: CoordinatorConfig
  creatorSigner: Address
}): Promise<{
  buyers: ResolvedBuyer[]
  walletClients: Map<string, WalletClient>
}> {
  const buyers: ResolvedBuyer[] = []
  const walletClients = new Map<string, WalletClient>()
  const signerAddresses = new Set<string>([params.creatorSigner.toLowerCase()])
  for (const buyer of params.config.buyers) {
    const account = signerAccountForAlias(buyer.signer)
    const signer = getAddress(account.address)
    if (signerAddresses.has(signer.toLowerCase())) {
      throw new Error(`Signer for ${buyer.id} must be an independent EOA`)
    }
    signerAddresses.add(signer.toLowerCase())
    const recipient = buyer.recipient === 'self' ? signer : getAddress(buyer.recipient)
    const wallet = createWalletClient({
      account,
      chain: ROBINHOOD_CHAIN,
      transport: http(rpcUrl()),
    })
    buyers.push({
      id: buyer.id,
      account,
      signer,
      recipient,
      amountWei: BigInt(buyer.amountWei),
      slippageBps: buyer.slippageBps,
    })
    walletClients.set(buyer.id, wallet)
  }
  const balances = await Promise.all(buyers.map((buyer) => params.client.getBalance({ address: buyer.signer })))
  for (const [index, buyer] of buyers.entries()) {
    if ((balances[index] ?? 0n) < buyer.amountWei) {
      throw new Error(`Buyer ${buyer.id} balance does not cover its configured ETH input`)
    }
  }
  return { buyers, walletClients }
}

export function prepareBuyerCalldata(buyers: readonly ResolvedBuyer[]): PreparedBuyer[] {
  return buyers.map((buyer) => ({
    ...buyer,
    calldataTemplate: encodeFunctionData({
      abi: curveAbi,
      functionName: 'buy',
      args: [buyer.amountWei, 1n, buyer.recipient],
    }),
  }))
}

export async function executePonsLaunch(params: {
  client: PublicClient
  account: LocalAccount
  wallet: WalletClient
  config: LaunchConfig
  buyers: readonly ResolvedBuyer[]
  confirmLive: boolean
  attemptPath: string
}): Promise<LaunchExecutionResult> {
  const creator = getAddress(params.account.address)
  const creatorBuy = params.config.coordinator.creatorBuy
  if (!creatorBuy) throw new Error('Pons launch requires a configured creator opening buy')
  await validatePreuploadedLogo(params.config.metadata.logo)
  const creatorBuyRecipient = creatorBuy.recipient === 'self'
    ? creator
    : getAddress(creatorBuy.recipient)
  const preflight = await validateLaunchPreflight({
    client: params.client,
    creator,
    creatorAccount: params.account,
    config: params.config,
    buyers: params.buyers,
    creatorBuyRecipient,
  })
  const preparedBuyers = prepareBuyerCalldata(params.buyers)
  const prior = await readJson(params.attemptPath)
  assertReusableLaunchAttempt(prior, params.config)

  const tokenParams = buildTokenParams(params.config, preflight.expectedEconomics)
  const requestedInput = BigInt(creatorBuy.amountWei)
  const value = preflight.launchFee + requestedInput
  const launchArtifactInputs = {
    schemaVersion: 1,
    route: 'launchAndBuy',
    config: params.config,
    creator,
    launchConfigId: launchConfigId(params.config.launchConfigId),
    salt: params.config.salt,
    tokenParams,
    snipeTaxExemptions: [],
    creatorRequestedQuoteInput: requestedInput,
    launchFee: preflight.launchFee,
    value,
  }
  await writeJson(params.attemptPath, {
    ...launchArtifactInputs,
    status: 'inputs_persisted',
  })
  let predictedToken: Address
  let predictedCurve: Address
  let probeTokensOut: bigint
  let configuredMinimumOutput: bigint
  let transaction: { to: Address; data: Hex; value: bigint }
  let gasEstimate: bigint
  let launchArtifactBase: Record<string, unknown>
  try {
    const probeData = encodeLaunchCall({
      config: params.config,
      tokenParams,
      quoteIn: requestedInput,
      minTokensOut: 1n,
      recipient: creatorBuyRecipient,
    })
    const probe = await params.client.call({
      account: creator,
      to: PONS_V2_LAUNCH_AND_BUY,
      data: probeData,
      value,
    })
    if (!probe.data) throw new Error('Positive-minimum launch probe returned no data')
    ;[predictedToken, predictedCurve, probeTokensOut] = decodeAbiParameters(
      parseAbiParameters('address token, address curve, uint256 tokensOut'),
      probe.data,
    )
    if (probeTokensOut <= 0n) throw new Error('Positive-minimum launch probe returned zero tokens')
    configuredMinimumOutput = minimumOutputForBps(probeTokensOut, creatorBuy.slippageBps)
    const data = encodeLaunchCall({
      config: params.config,
      tokenParams,
      quoteIn: requestedInput,
      minTokensOut: configuredMinimumOutput,
      recipient: creatorBuyRecipient,
    })
    transaction = { to: PONS_V2_LAUNCH_AND_BUY, data, value }
    ;[gasEstimate] = await Promise.all([
      params.client.estimateGas({ account: creator, ...transaction }),
      params.client.call({ account: creator, ...transaction }),
    ])
    await assertNativeFunding(params.client, creator, value, gasEstimate)

    launchArtifactBase = {
      ...launchArtifactInputs,
      transaction,
      probe: { minimumTokensOut: '1', returnedTokensOut: probeTokensOut },
      configuredMinimumOutput,
      gasEstimate,
    }
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: params.confirmLive ? 'prepared' : 'simulated',
    })
  } catch (error) {
    const failure = classifyFailure(error)
    await writeJson(params.attemptPath, {
      ...launchArtifactInputs,
      status: 'preparation_failed',
      failureClass: failure.failureClass,
      ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
      ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
      error: failure.message,
    })
    throw new Error(failure.message)
  }

  const base: LaunchExecutionResult = {
    status: 'simulated',
    token: getAddress(predictedToken),
    curve: getAddress(predictedCurve),
    gasEstimate,
    preflight,
    transaction,
    probeTokensOut,
    configuredMinimumOutput,
    preparedBuyers,
  }
  if (!params.confirmLive) return base

  await writeJson(params.attemptPath, {
    ...launchArtifactBase,
    status: 'submission_started',
  })
  let hash: Hex
  try {
    hash = await params.wallet.sendTransaction({
      ...transaction,
      gas: gasEstimate,
      account: params.account,
      chain: ROBINHOOD_CHAIN,
    })
  } catch (error) {
    const failure = classifyFailure(error)
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'submission_ambiguous',
      failureClass: 'broadcast_uncertainty',
      underlyingFailureClass: failure.failureClass,
      ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
      ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
      error: failure.message,
    })
    throw new Error('Launch send outcome is ambiguous; reconcile the chain before any retry')
  }
  try {
    await writeJson(params.attemptPath, { ...launchArtifactBase, status: 'submitted', hash })
  } catch (error) {
    const failure = classifyFailure(error)
    try {
      await writeJson(params.attemptPath, {
        ...launchArtifactBase,
        status: 'submission_ambiguous',
        hash,
        failureClass: 'local_validation',
        error: `Known launch hash could not be checkpointed: ${failure.message}`,
      })
    } catch {
      // The initial submission_started marker still prevents automatic replay.
    }
    throw new Error(
      `Launch returned known hash ${hash}, but artifact checkpointing failed; reconcile before retrying`,
    )
  }
  let receipt: Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  try {
    receipt = await params.client.waitForTransactionReceipt({ hash })
  } catch (error) {
    const failure = classifyFailure(error)
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'receipt_wait_ambiguous',
      hash,
      failureClass: 'broadcast_uncertainty',
      underlyingFailureClass: failure.failureClass,
      ...(failure.contractError === undefined ? {} : { contractError: failure.contractError }),
      ...(failure.revertData === undefined ? {} : { revertData: failure.revertData }),
      error: failure.message,
    })
    throw new Error(`Launch receipt for known hash ${hash} is unresolved; reconcile manually`)
  }
  if (receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) {
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'receipt_mismatch',
      hash,
      receipt,
      failureClass: 'receipt_failure',
    })
    throw new Error('Launch receipt transaction hash does not match the returned send hash')
  }
  if (receipt.status !== 'success') {
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'receipt_failed',
      hash,
      receipt,
      failureClass: 'receipt_failure',
    })
    throw new Error(`Launch transaction failed: ${hash}`)
  }

  const headFeed = new HeadFeed(params.client)
  await headFeed.start()
  try {
    const handoff = await verifyNewLaunch({
      client: params.client,
      hash,
      receipt,
      creator,
      config: params.config,
      preflight,
      creatorBuyRecipient,
      requestedInput,
      configuredMinimumOutput,
      expectedToken: getAddress(predictedToken),
      expectedCurve: getAddress(predictedCurve),
    })
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'launch_confirmed',
      hash,
      receipt,
      handoff,
    })
    return { ...base, status: 'confirmed', hash, receipt, handoff, headFeed }
  } catch (error) {
    headFeed.stop()
    await writeJson(params.attemptPath, {
      ...launchArtifactBase,
      status: 'launch_validation_failed',
      hash,
      receipt,
      ...classifyFailure(error),
    })
    throw error
  }
}

function buildTokenParams(config: LaunchConfig, economics: Hex): TokenParams {
  return {
    name: config.name,
    symbol: config.symbol,
    logo: config.metadata.logo,
    description: config.metadata.description,
    socials: config.metadata.socials,
    creatorFeeRecipient: getAddress(config.creatorFeeRecipient),
    creatorTaxBps: config.creatorTaxBps,
    buybackEnabled: config.buybackEnabled,
    expectedEconomics: economics,
    salt: config.salt as Hex,
  }
}

export function encodeLaunchCall(params: {
  config: LaunchConfig
  tokenParams: TokenParams
  quoteIn: bigint
  minTokensOut: bigint
  recipient: Address
}): Hex {
  return encodeFunctionData({
    abi: launchAndBuyAbi,
    functionName: 'launchAndBuy',
    args: [
      params.tokenParams,
      launchConfigId(params.config.launchConfigId),
      NATIVE_PAIR_TOKEN,
      params.quoteIn,
      params.minTokensOut,
      params.recipient,
      [],
    ],
  })
}

async function assertNativeFunding(
  client: PublicClient,
  account: Address,
  value: bigint,
  gas: bigint,
): Promise<void> {
  const [balance, gasPrice] = await Promise.all([
    client.getBalance({ address: account }),
    client.getGasPrice(),
  ])
  if (balance < value + gas * gasPrice) {
    throw new Error('Creator balance does not cover launch value and estimated gas')
  }
}

function assertReusableLaunchAttempt(value: unknown, config: LaunchConfig): void {
  if (typeof value !== 'object' || value === null || !('status' in value)) return
  const attempt = value as { status?: unknown; config?: unknown }
  if (attempt.config !== undefined && JSON.stringify(attempt.config) !== JSON.stringify(config)) {
    throw new Error('Existing launch artifact has different inputs; preserve the configured salt and reconcile manually')
  }
  const blocked = new Set([
    'submission_started', 'submission_ambiguous', 'submitted', 'receipt_wait_ambiguous', 'receipt_mismatch',
    'receipt_failed', 'launch_validation_failed', 'launch_confirmed', 'confirmed',
  ])
  if (typeof attempt.status === 'string' && blocked.has(attempt.status)) {
    throw new Error('Existing launch artifact records an attempted launch; reconcile the chain before retrying')
  }
}

async function verifyNewLaunch(params: {
  client: PublicClient
  hash: Hex
  receipt: Awaited<ReturnType<PublicClient['waitForTransactionReceipt']>>
  creator: Address
  config: LaunchConfig
  preflight: LaunchPreflight
  creatorBuyRecipient: Address
  requestedInput: bigint
  configuredMinimumOutput: bigint
  expectedToken: Address
  expectedCurve: Address
}): Promise<VerifiedLaunchHandoff> {
  const transaction = await params.client.getTransaction({ hash: params.hash })
  if (transaction.hash.toLowerCase() !== params.receipt.transactionHash.toLowerCase()) {
    throw new Error('Launch transaction and receipt hashes disagree')
  }
  if (getAddress(transaction.from) !== params.creator) throw new Error('Launch transaction sender is not the creator signer')
  if (!transaction.to || getAddress(transaction.to) !== PONS_V2_LAUNCH_AND_BUY) {
    throw new Error('Launch transaction target is not the pinned launch-and-buy forwarder')
  }
  const decoded = decodeFunctionData({ abi: launchAndBuyAbi, data: transaction.input })
  if (decoded.functionName !== 'launchAndBuy') throw new Error('Launch transaction calldata is not launchAndBuy')
  const args = decoded.args as readonly unknown[]
  const tokenParams = asRecord(args[0], TOKEN_PARAM_FIELDS)
  const configId = asBigInt(args[1], 'launchConfigId')
  const pairToken = asAddress(args[2], 'pairToken')
  const quoteIn = asBigInt(args[3], 'quoteIn')
  const minimumTokensOut = asBigInt(args[4], 'minTokensOut')
  const recipient = asAddress(args[5], 'creator recipient')
  const exemptions = asArray(args[6], 'snipeTaxExemptions')
  if (configId !== launchConfigId(params.config.launchConfigId)) {
    throw new Error('Decoded launchAndBuy launchConfigId does not match configuration')
  }
  if (pairToken !== NATIVE_PAIR_TOKEN) throw new Error('Launch calldata did not use native ETH')
  if (quoteIn !== params.requestedInput || minimumTokensOut !== params.configuredMinimumOutput) {
    throw new Error('Launch calldata input or positive minimum differs from the prepared launch')
  }
  if (recipient !== params.creatorBuyRecipient || exemptions.length !== 0) {
    throw new Error('Launch calldata recipient or empty exemption list mismatch')
  }
  if (asAddress(tokenParams.creatorFeeRecipient, 'creatorFeeRecipient') !== getAddress(params.config.creatorFeeRecipient)
      || asBigInt(tokenParams.creatorTaxBps, 'creatorTaxBps') !== BigInt(params.config.creatorTaxBps)
      || tokenParams.buybackEnabled !== params.config.buybackEnabled
      || asHex(tokenParams.expectedEconomics, 'expectedEconomics') !== params.preflight.expectedEconomics
      || asHex(tokenParams.salt, 'salt') !== params.config.salt) {
    throw new Error('Decoded TokenParams differ from preflight authority')
  }
  assertTokenMetadata(tokenParams, params.config)
  if (transaction.value !== params.preflight.launchFee + quoteIn) {
    throw new Error('Launch transaction value does not equal the live launch fee plus creator quote')
  }
  const launchEvent = findTokenLaunched(params.receipt.logs)
  if (!launchEvent) throw new Error('Receipt has no factory TokenLaunched event')
  if (launchEvent.token !== params.expectedToken || launchEvent.curve !== params.expectedCurve) {
    throw new Error('TokenLaunched token or curve differs from the positive simulation')
  }
  if (launchEvent.deployer !== params.creator || launchEvent.pairToken !== NATIVE_PAIR_TOKEN) {
    throw new Error('TokenLaunched deployer or native pair mismatch')
  }
  if (launchEvent.launchConfigId !== configId) {
    throw new Error('TokenLaunched launchConfigId differs from launch calldata')
  }
  if (launchEvent.graduationThreshold !== params.preflight.graduationThreshold) {
    throw new Error('TokenLaunched graduation threshold differs from live launch configuration')
  }

  const launchBlock = params.receipt.blockNumber
  const [factoryState, tokenName, tokenSymbol, tokenInfo, curveToken, curveDeployer, curvePair, isNative, feeBps, creatorTaxBps, currentTax, creatorExempt, block, launchFee, maxCreatorTaxBps, snipeTaxStartBps, snipeTaxSeconds, launchConfig, historicalEconomics] = await Promise.all([
    params.client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'getLaunchedToken', args: [launchEvent.token], blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.token, abi: erc20Abi, functionName: 'name', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.token, abi: erc20Abi, functionName: 'symbol', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.token, abi: tokenInfoAbi, functionName: 'getTokenInfo', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'token', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'deployer', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'pairToken', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'isNativeQuote', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'feeBps', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'creatorTaxBps', blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'currentSnipeTaxBps', args: [params.creatorBuyRecipient], blockNumber: launchBlock }),
    params.client.readContract({ address: launchEvent.curve, abi: curveAbi, functionName: 'snipeTaxExempt', args: [params.creatorBuyRecipient], blockNumber: launchBlock }),
    params.client.getBlock({ blockNumber: launchBlock }),
    params.client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'launchFee', blockNumber: launchBlock }),
    params.client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'maxCreatorTaxBps', blockNumber: launchBlock }),
    params.client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxStartBps', blockNumber: launchBlock }),
    params.client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'snipeTaxSeconds', blockNumber: launchBlock }),
    params.client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'getLaunchConfig',
      args: [configId],
      blockNumber: launchBlock,
    }),
    params.client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'previewLaunchEconomics',
      args: [configId, NATIVE_PAIR_TOKEN],
      blockNumber: launchBlock,
    }),
  ])
  assertFactoryLaunchRecord(factoryState, {
    token: launchEvent.token,
    curve: launchEvent.curve,
    deployer: params.creator,
    creatorFeeRecipient: getAddress(params.config.creatorFeeRecipient),
    pairToken: NATIVE_PAIR_TOKEN,
    graduationThreshold: launchEvent.graduationThreshold,
    creatorTaxBps: BigInt(params.config.creatorTaxBps),
    buybackEnabled: params.config.buybackEnabled,
  })
  assertTokenNameAndSymbol(tokenName, tokenSymbol, tokenParams)
  assertOnChainTokenMetadata(tokenInfo, params.creator, tokenParams)
  if (getAddress(curveToken) !== launchEvent.token || getAddress(curveDeployer) !== params.creator
      || getAddress(curvePair) !== NATIVE_PAIR_TOKEN || !isNative) {
    throw new Error('Resolved curve token, deployer, or native-quote identity mismatch')
  }
  if (creatorTaxBps !== BigInt(params.config.creatorTaxBps)) {
    throw new Error('Curve creatorTaxBps differs from TokenParams')
  }
  if (currentTax !== 0n || !creatorExempt) throw new Error('Creator opening recipient is not exempt on the launch curve')
  if (launchFee !== params.preflight.launchFee || maxCreatorTaxBps !== params.preflight.maxCreatorTaxBps
      || snipeTaxStartBps !== params.preflight.snipeTaxStartBps || snipeTaxSeconds !== params.preflight.snipeTaxSeconds) {
    throw new Error('Live launch settings changed between preflight and launch inclusion')
  }
  if (!launchConfig.enabled
      || BigInt(launchConfig.supply) !== params.preflight.launchSupply
      || BigInt(launchConfig.curveFeeBps) !== params.preflight.curveFeeBps
      || BigInt(launchConfig.phantomQuote) !== params.preflight.phantomQuote
      || BigInt(launchConfig.graduationThreshold) !== params.preflight.graduationThreshold
      || historicalEconomics !== params.preflight.expectedEconomics) {
    throw new Error('Historical launch configuration or economics differ from preflight')
  }

  const allOpeningBuys = findCurveBuys(params.receipt.logs, launchEvent.curve)
  if (allOpeningBuys.length !== 1) throw new Error('Launch receipt must contain one opening CurveBuy')
  const curveBuy = allOpeningBuys
    .filter((event) => event.recipient === params.creatorBuyRecipient)
  if (curveBuy.length !== 1) throw new Error('Receipt must contain exactly one creator opening CurveBuy')
  const opening = curveBuy[0]
  if (!opening || (opening.buyer !== params.creator && opening.buyer !== PONS_V2_LAUNCH_AND_BUY)) {
    throw new Error('Opening CurveBuy buyer is neither creator nor launch forwarder')
  }
  const refund = refundForBuyer(params.receipt.logs, launchEvent.curve, opening.buyer)
  assertRefundsMatchBuyers(params.receipt.logs, launchEvent.curve, new Set([opening.buyer]))
  if (opening.quoteIn + refund !== params.requestedInput) {
    throw new Error('Opening CurveBuy actual input and buyer-keyed refund do not reconcile')
  }
  if (opening.tokensOut < params.configuredMinimumOutput || opening.tokensOut <= 0n) {
    throw new Error('Opening CurveBuy output is below its configured positive minimum')
  }
  const openingSnipeTax = snipeTaxForRecipient(params.receipt.logs, launchEvent.curve, params.creatorBuyRecipient)
  if (openingSnipeTax !== 0n) throw new Error('Creator opening buy unexpectedly paid snipe tax')
  const expectedFee = opening.quoteIn * feeBps / 10_000n
  const expectedTax = opening.quoteIn * creatorTaxBps / 10_000n
  if (opening.fee !== expectedFee || opening.tax !== expectedTax) {
    throw new Error('Opening CurveBuy fees or creator tax do not match Pons integer math')
  }

  return parseVerifiedLaunchHandoff({
    schemaVersion: 2,
    status: 'verified',
    chainId: ROBINHOOD_CHAIN_ID,
    factory: PONS_V2_FACTORY,
    launchAndBuyForwarder: PONS_V2_LAUNCH_AND_BUY,
    launchTransaction: params.hash,
    launchBlock: launchBlock.toString(),
    launchBlockTimestamp: block.timestamp.toString(),
    launchSender: params.creator,
    entrypoint: 'launch_and_buy',
    launchLogIndex: launchEvent.logIndex,
    salt: params.config.salt,
    name: params.config.name,
    symbol: params.config.symbol,
    logo: params.config.metadata.logo,
    description: params.config.metadata.description,
    socials: params.config.metadata.socials,
    token: launchEvent.token,
    curve: launchEvent.curve,
    deployer: launchEvent.deployer,
    creatorFeeRecipient: getAddress(params.config.creatorFeeRecipient),
    creatorBuyRecipient: params.creatorBuyRecipient,
    launchConfigId: configId.toString(),
    pairToken: NATIVE_PAIR_TOKEN,
    expectedEconomics: asHex(tokenParams.expectedEconomics, 'expectedEconomics'),
    creatorRequestedQuoteInput: params.requestedInput.toString(),
    creatorConfiguredMinimumOutput: params.configuredMinimumOutput.toString(),
    creatorActualQuoteInput: opening.quoteIn.toString(),
    creatorTokensReceived: opening.tokensOut.toString(),
    creatorRefund: refund.toString(),
    creatorBaseFee: expectedFee.toString(),
    creatorTax: opening.tax.toString(),
    creatorTaxBps: creatorTaxBps.toString(),
    buybackEnabled: params.config.buybackEnabled,
    creatorSnipeTax: openingSnipeTax.toString(),
    declaredSnipeTaxExemptions: [],
    snipeTaxStartBps: snipeTaxStartBps.toString(),
    snipeTaxSeconds: snipeTaxSeconds.toString(),
    phase: 0,
    graduationThreshold: launchEvent.graduationThreshold.toString(),
    verificationTimestamp: new Date().toISOString(),
  })
}

export async function validateHandoffOnChain(
  client: PublicClient,
  handoff: VerifiedLaunchHandoff,
): Promise<void> {
  await assertPonsRuntime(client)
  const hash = handoff.launchTransaction as Hex
  const receipt = await client.getTransactionReceipt({ hash })
  if (receipt.status !== 'success' || receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) {
    throw new Error('Handoff launch receipt is absent, failed, or hash-mismatched')
  }
  if (receipt.blockNumber.toString() !== handoff.launchBlock) {
    throw new Error('Handoff launch block differs from the confirmed receipt')
  }
  const transaction = await client.getTransaction({ hash })
  if (getAddress(transaction.from) !== getAddress(handoff.launchSender)
      || !transaction.to || getAddress(transaction.to) !== PONS_V2_LAUNCH_AND_BUY) {
    throw new Error('Handoff launch sender or forwarder target mismatch')
  }
  const decoded = decodeFunctionData({ abi: launchAndBuyAbi, data: transaction.input })
  if (decoded.functionName !== 'launchAndBuy') throw new Error('Handoff transaction is not launchAndBuy')
  const args = decoded.args as readonly unknown[]
  const tokenParams = asRecord(args[0], TOKEN_PARAM_FIELDS)
  const dataConfigId = asBigInt(args[1], 'launchConfigId')
  const pairToken = asAddress(args[2], 'pairToken')
  const requestedInput = asBigInt(args[3], 'quoteIn')
  const minimum = asBigInt(args[4], 'minTokensOut')
  const recipient = asAddress(args[5], 'creator recipient')
  const exemptions = asArray(args[6], 'snipeTaxExemptions')
  if (dataConfigId.toString() !== handoff.launchConfigId
      || pairToken !== NATIVE_PAIR_TOKEN
      || minimum.toString() !== handoff.creatorConfiguredMinimumOutput
      || requestedInput.toString() !== handoff.creatorRequestedQuoteInput
      || recipient !== getAddress(handoff.creatorBuyRecipient)
      || exemptions.length !== 0) {
    throw new Error('Handoff does not match decoded launchAndBuy calldata')
  }
  if (asHex(tokenParams.salt, 'salt') !== handoff.salt
      || asHex(tokenParams.expectedEconomics, 'expectedEconomics') !== handoff.expectedEconomics
      || asAddress(tokenParams.creatorFeeRecipient, 'creatorFeeRecipient') !== getAddress(handoff.creatorFeeRecipient)) {
    throw new Error('Handoff salt, economics, or creator fee recipient differs from launch calldata')
  }
  assertTokenMetadataFromHandoff(tokenParams, handoff)
  if (asBigInt(tokenParams.creatorTaxBps, 'creatorTaxBps').toString() !== handoff.creatorTaxBps
      || tokenParams.buybackEnabled !== handoff.buybackEnabled) {
    throw new Error('Handoff creator tax or buyback state differs from launch calldata')
  }
  const launchEvent = findTokenLaunched(receipt.logs)
  if (!launchEvent || launchEvent.logIndex !== handoff.launchLogIndex
      || launchEvent.token !== getAddress(handoff.token)
      || launchEvent.curve !== getAddress(handoff.curve)
      || launchEvent.deployer !== getAddress(handoff.deployer)
      || launchEvent.pairToken !== NATIVE_PAIR_TOKEN
      || launchEvent.launchConfigId !== dataConfigId
      || launchEvent.graduationThreshold.toString() !== handoff.graduationThreshold) {
    throw new Error('Handoff TokenLaunched event does not match transaction authority')
  }
  const [historical, tokenName, tokenSymbol, tokenInfo, launchFee, curveFeeBps, snipeTaxStartBps, snipeTaxSeconds, launchConfig, historicalEconomics] = await Promise.all([
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'getLaunchedToken',
      args: [getAddress(handoff.token)],
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: getAddress(handoff.token),
      abi: erc20Abi,
      functionName: 'name',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: getAddress(handoff.token),
      abi: erc20Abi,
      functionName: 'symbol',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: getAddress(handoff.token),
      abi: tokenInfoAbi,
      functionName: 'getTokenInfo',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'launchFee',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: getAddress(handoff.curve),
      abi: curveAbi,
      functionName: 'feeBps',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'snipeTaxStartBps',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'snipeTaxSeconds',
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'getLaunchConfig',
      args: [dataConfigId],
      blockNumber: receipt.blockNumber,
    }),
    client.readContract({
      address: PONS_V2_FACTORY,
      abi: factoryAbi,
      functionName: 'previewLaunchEconomics',
      args: [dataConfigId, NATIVE_PAIR_TOKEN],
      blockNumber: receipt.blockNumber,
    }),
  ])
  if (transaction.value !== launchFee + requestedInput) {
    throw new Error('Handoff launch value differs from historical launch fee plus opening input')
  }
  assertFactoryLaunchRecord(historical, {
    token: getAddress(handoff.token),
    curve: getAddress(handoff.curve),
    deployer: getAddress(handoff.deployer),
    creatorFeeRecipient: getAddress(handoff.creatorFeeRecipient),
    pairToken: NATIVE_PAIR_TOKEN,
    graduationThreshold: BigInt(handoff.graduationThreshold),
    creatorTaxBps: asBigInt(tokenParams.creatorTaxBps, 'creatorTaxBps'),
    buybackEnabled: tokenParams.buybackEnabled === true,
  })
  assertTokenNameAndSymbol(tokenName, tokenSymbol, tokenParams)
  assertOnChainTokenMetadata(tokenInfo, getAddress(handoff.deployer), tokenParams)
  if (!launchConfig.enabled
      || BigInt(launchConfig.graduationThreshold) !== BigInt(handoff.graduationThreshold)
      || historicalEconomics !== handoff.expectedEconomics
      || snipeTaxStartBps.toString() !== handoff.snipeTaxStartBps
      || snipeTaxSeconds.toString() !== handoff.snipeTaxSeconds) {
    throw new Error('Handoff launch config, economics, or snipe-tax schedule differs from launch-block state')
  }
  const block = await client.getBlock({ blockNumber: receipt.blockNumber })
  if (block.timestamp.toString() !== handoff.launchBlockTimestamp) {
    throw new Error('Handoff launch timestamp differs from its block')
  }
  const allOpeningBuys = findCurveBuys(receipt.logs, getAddress(handoff.curve))
  const opening = allOpeningBuys
    .filter((event) => event.recipient === getAddress(handoff.creatorBuyRecipient))
  if (allOpeningBuys.length !== 1 || opening.length !== 1 || !opening[0]) {
    throw new Error('Handoff creator CurveBuy is missing or ambiguous')
  }
  const refund = refundForBuyer(receipt.logs, getAddress(handoff.curve), opening[0].buyer)
  assertRefundsMatchBuyers(receipt.logs, getAddress(handoff.curve), new Set([opening[0].buyer]))
  if (opening[0].buyer !== getAddress(handoff.launchSender) && opening[0].buyer !== PONS_V2_LAUNCH_AND_BUY) {
    throw new Error('Handoff opening buyer identity mismatch')
  }
  if (opening[0].quoteIn.toString() !== handoff.creatorActualQuoteInput
      || opening[0].tokensOut.toString() !== handoff.creatorTokensReceived
      || refund.toString() !== handoff.creatorRefund
      || opening[0].quoteIn + refund !== requestedInput
      || opening[0].tax.toString() !== handoff.creatorTax
      || asBigInt(tokenParams.creatorTaxBps, 'creatorTaxBps').toString() !== handoff.creatorTaxBps) {
    throw new Error('Handoff creator fill does not match its receipt events')
  }
  if (opening[0].fee !== opening[0].quoteIn * curveFeeBps / 10_000n
      || opening[0].tax !== opening[0].quoteIn * BigInt(handoff.creatorTaxBps) / 10_000n
      || opening[0].tokensOut < minimum
      || opening[0].fee.toString() !== handoff.creatorBaseFee) {
    throw new Error('Handoff creator fee, tax, or positive minimum does not match Pons integer math')
  }
  if (snipeTaxForRecipient(receipt.logs, getAddress(handoff.curve), getAddress(handoff.creatorBuyRecipient)).toString()
      !== handoff.creatorSnipeTax || handoff.creatorSnipeTax !== '0') {
    throw new Error('Handoff creator snipe-tax settlement mismatch')
  }
  await assertCurrentLaunchState(client, handoff)
}

export async function assertCurrentLaunchState(
  client: PublicClient,
  handoff: VerifiedLaunchHandoff,
  blockNumber?: bigint,
): Promise<void> {
  const token = getAddress(handoff.token)
  const curve = getAddress(handoff.curve)
  const [factoryState, curveToken, curveDeployer, curvePair, isNative, readyToGraduate, graduated, code] = await Promise.all([
    client.readContract({ address: PONS_V2_FACTORY, abi: factoryAbi, functionName: 'getLaunchedToken', args: [token], ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'token', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'deployer', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'pairToken', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'isNativeQuote', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'readyToGraduate', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.readContract({ address: curve, abi: curveAbi, functionName: 'graduated', ...(blockNumber === undefined ? {} : { blockNumber }) }),
    client.getBytecode({ address: curve }),
  ])
  assertFactoryLaunchRecord(factoryState, {
    token,
    curve,
    deployer: getAddress(handoff.deployer),
    creatorFeeRecipient: getAddress(handoff.creatorFeeRecipient),
    pairToken: NATIVE_PAIR_TOKEN,
    graduationThreshold: BigInt(handoff.graduationThreshold),
    creatorTaxBps: BigInt(handoff.creatorTaxBps),
    buybackEnabled: handoff.buybackEnabled,
  })
  if (getAddress(curveToken) !== token || getAddress(curveDeployer) !== getAddress(handoff.deployer)
      || getAddress(curvePair) !== NATIVE_PAIR_TOKEN || !isNative || !code || code === '0x') {
    throw new Error('Live handoff curve identity or native pair is invalid')
  }
  if (field(factoryState, 'phase', 10) !== 0 && field(factoryState, 'phase', 10) !== 0n) {
    throw new Error('Launch is no longer in phase 0')
  }
  if (readyToGraduate || graduated) throw new Error('Launch is ready to graduate or already graduated')
}

function assertFactoryLaunchRecord(value: unknown, expected: {
  token: Address
  curve: Address
  deployer: Address
  creatorFeeRecipient: Address
  pairToken: Address
  graduationThreshold: bigint
  creatorTaxBps: bigint
  buybackEnabled: boolean
}): void {
  const actual = {
    token: asAddress(field(value, 'token', 0), 'factory token'),
    curve: asAddress(field(value, 'curve', 1), 'factory curve'),
    deployer: asAddress(field(value, 'deployer', 2), 'factory deployer'),
    creatorFeeRecipient: asAddress(field(value, 'creatorFeeRecipient', 3), 'creatorFeeRecipient'),
    pairToken: asAddress(field(value, 'pairToken', 4), 'factory pairToken'),
    graduationThreshold: asBigInt(field(value, 'graduationThreshold', 5), 'graduationThreshold'),
    creatorTaxBps: asBigInt(field(value, 'creatorTaxBps', 8), 'creatorTaxBps'),
    buybackEnabled: field(value, 'buybackEnabled', 9) === true,
    phase: asBigInt(field(value, 'phase', 10), 'phase'),
    exists: field(value, 'exists', 14) === true,
  }
  if (!actual.exists
      || actual.token !== expected.token || actual.curve !== expected.curve
      || actual.deployer !== expected.deployer
      || actual.creatorFeeRecipient !== expected.creatorFeeRecipient
      || actual.pairToken !== expected.pairToken
      || actual.graduationThreshold !== expected.graduationThreshold
      || actual.creatorTaxBps !== expected.creatorTaxBps
      || actual.buybackEnabled !== expected.buybackEnabled) {
    throw new Error('getLaunchedToken fields contradict validated launch event and calldata')
  }
  if (actual.phase !== 0n) {
    const phaseName = ['NotGraduated', 'Swept', 'PoolCreated', 'Rescued'][Number(actual.phase)] ?? 'Unknown'
    throw new Error(`Factory launch reached terminal phase ${phaseName} (${actual.phase})`)
  }
  // getLaunchedToken has no launchConfigId field. Its authority remains the
  // independently matched TokenLaunched event and launchAndBuy calldata.
}

type LaunchEvent = {
  token: Address
  curve: Address
  deployer: Address
  pairToken: Address
  launchConfigId: bigint
  graduationThreshold: bigint
  logIndex: number
}

type BuyEvent = {
  buyer: Address
  recipient: Address
  quoteIn: bigint
  tokensOut: bigint
  fee: bigint
  tax: bigint
}

function findTokenLaunched(logs: readonly { address: Address; data: Hex; topics: readonly Hex[]; logIndex?: number | bigint | null }[]): LaunchEvent | undefined {
  const matches: LaunchEvent[] = []
  for (const log of logs) {
    if (log.address.toLowerCase() !== PONS_V2_FACTORY.toLowerCase()
        || log.topics[0]?.toLowerCase() !== TOKEN_LAUNCHED_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: factoryAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName !== 'TokenLaunched') continue
      const logIndex = Number(log.logIndex)
      if (log.logIndex === undefined || log.logIndex === null || !Number.isSafeInteger(logIndex) || logIndex < 0) {
        throw new Error('TokenLaunched log index is unavailable')
      }
      matches.push({
        token: getAddress(decoded.args.token),
        curve: getAddress(decoded.args.curve),
        deployer: getAddress(decoded.args.deployer),
        pairToken: getAddress(decoded.args.pairToken),
        launchConfigId: decoded.args.launchConfigId,
        graduationThreshold: decoded.args.graduationThreshold,
        logIndex,
      })
    } catch {
      throw new Error('Factory TokenLaunched log has malformed event data')
    }
  }
  if (matches.length > 1) throw new Error('Receipt contains multiple factory TokenLaunched events')
  return matches[0]
}

function findCurveBuys(
  logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[],
  curve: Address,
): BuyEvent[] {
  const events: BuyEvent[] = []
  for (const log of logs) {
    if (log.address.toLowerCase() !== curve.toLowerCase()
        || log.topics[0]?.toLowerCase() !== CURVE_BUY_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: curveAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName === 'CurveBuy') {
        events.push({
          buyer: getAddress(decoded.args.buyer),
          recipient: getAddress(decoded.args.recipient),
          quoteIn: decoded.args.quoteIn,
          tokensOut: decoded.args.tokensOut,
          fee: decoded.args.fee,
          tax: decoded.args.tax,
        })
      }
    } catch {
      throw new Error('Curve CurveBuy log has malformed event data')
    }
  }
  return events
}

function refundForBuyer(
  logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[],
  curve: Address,
  buyer: Address,
): bigint {
  const refunds: bigint[] = []
  for (const log of logs) {
    if (log.address.toLowerCase() !== curve.toLowerCase()
        || log.topics[0]?.toLowerCase() !== CURVE_REFUND_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: curveAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName !== 'CurveBuyRefunded') throw new Error('Refund event topic mismatch')
      if (getAddress(decoded.args.buyer) === buyer) {
        refunds.push(decoded.args.refund)
      }
    } catch {
      throw new Error('Curve CurveBuyRefunded log has malformed event data')
    }
  }
  if (refunds.length > 1) throw new Error('Multiple CurveBuyRefunded events match one buyer')
  return refunds[0] ?? 0n
}

function assertRefundsMatchBuyers(
  logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[],
  curve: Address,
  buyers: ReadonlySet<Address>,
): void {
  for (const log of logs) {
    if (log.address.toLowerCase() !== curve.toLowerCase()
        || log.topics[0]?.toLowerCase() !== CURVE_REFUND_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: curveAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName !== 'CurveBuyRefunded') throw new Error('Refund event topic mismatch')
      if (!buyers.has(getAddress(decoded.args.buyer))) {
        throw new Error('CurveBuyRefunded buyer does not match a CurveBuy in the transaction')
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('does not match a CurveBuy')) throw error
      throw new Error('Curve CurveBuyRefunded log has malformed event data')
    }
  }
}

function snipeTaxForRecipient(
  logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[],
  curve: Address,
  recipient: Address,
): bigint {
  let total = 0n
  for (const log of logs) {
    if (log.address.toLowerCase() !== curve.toLowerCase()
        || log.topics[0]?.toLowerCase() !== SNIPE_TAX_TOPIC.toLowerCase()) continue
    try {
      const decoded = decodeEventLog({
        abi: curveAbi,
        data: log.data,
        topics: [...log.topics] as [Hex, ...Hex[]],
        strict: true,
      })
      if (decoded.eventName === 'SnipeTaxCharged' && getAddress(decoded.args.recipient) === recipient) {
        total += decoded.args.amount
      } else if (decoded.eventName === 'SnipeTaxCharged') {
        throw new Error('SnipeTaxCharged recipient differs from the expected buy recipient')
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('differs from the expected buy recipient')) throw error
      throw new Error('Curve SnipeTaxCharged log has malformed event data')
    }
  }
  return total
}

function field(value: unknown, name: string, index: number): unknown {
  if (typeof value === 'object' && value !== null && name in value) {
    return (value as Record<string, unknown>)[name]
  }
  if (Array.isArray(value)) return value[index]
  return undefined
}

function asRecord(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (Array.isArray(value)) {
    if (value.length < keys.length) throw new Error('Decoded tuple is incomplete')
    return Object.fromEntries(keys.map((key, index) => [key, value[index]]))
  }
  if (typeof value !== 'object' || value === null) throw new Error('Decoded launch params are malformed')
  const record = value as Record<string, unknown>
  if (keys.some((key) => !(key in record))) throw new Error('Decoded launch params are incomplete')
  return record
}

function assertTokenMetadata(tokenParams: Record<string, unknown>, config: LaunchConfig): void {
  if (asString(tokenParams.name, 'name') !== config.name
      || asString(tokenParams.symbol, 'symbol') !== config.symbol
      || asString(tokenParams.logo, 'logo') !== config.metadata.logo
      || asString(tokenParams.description, 'description') !== config.metadata.description) {
    throw new Error('Decoded token metadata differs from configuration')
  }
  const socials = asRecord(tokenParams.socials, ['twitter', 'telegram', 'discord', 'website', 'farcaster'])
  for (const key of ['twitter', 'telegram', 'discord', 'website', 'farcaster'] as const) {
    if (asString(socials[key], `socials.${key}`) !== config.metadata.socials[key]) {
      throw new Error(`Decoded socials.${key} differs from configuration`)
    }
  }
}

export function assertOnChainTokenMetadata(
  value: unknown,
  expectedDeployer: Address,
  tokenParams: Record<string, unknown>,
): void {
  const socialsFields = ['twitter', 'telegram', 'discord', 'website', 'farcaster'] as const
  const actualSocials = asRecord(field(value, 'tokenSocials', 3), socialsFields)
  const expectedSocials = asRecord(tokenParams.socials, socialsFields)
  if (asAddress(field(value, 'tokenDeployer', 0), 'token info deployer') !== expectedDeployer
      || asString(field(value, 'tokenLogo', 1), 'token info logo') !== asString(tokenParams.logo, 'logo')
      || asString(field(value, 'tokenDescription', 2), 'token info description')
        !== asString(tokenParams.description, 'description')) {
    throw new Error('On-chain token metadata differs from launch calldata')
  }
  for (const key of socialsFields) {
    if (asString(actualSocials[key], `token info socials.${key}`)
        !== asString(expectedSocials[key], `socials.${key}`)) {
      throw new Error(`On-chain token metadata socials.${key} differs from launch calldata`)
    }
  }
}

function assertTokenNameAndSymbol(
  tokenName: string,
  tokenSymbol: string,
  tokenParams: Record<string, unknown>,
): void {
  if (tokenName !== asString(tokenParams.name, 'name')
      || tokenSymbol !== asString(tokenParams.symbol, 'symbol')) {
    throw new Error('On-chain token name or symbol differs from launch calldata')
  }
}

function assertTokenMetadataFromHandoff(
  tokenParams: Record<string, unknown>,
  handoff: VerifiedLaunchHandoff,
): void {
  if (asString(tokenParams.name, 'name') !== handoff.name
      || asString(tokenParams.symbol, 'symbol') !== handoff.symbol
      || asString(tokenParams.logo, 'logo') !== handoff.logo
      || asString(tokenParams.description, 'description') !== handoff.description) {
    throw new Error('Handoff token metadata differs from launch calldata')
  }
  const socials = asRecord(tokenParams.socials, ['twitter', 'telegram', 'discord', 'website', 'farcaster'])
  for (const key of ['twitter', 'telegram', 'discord', 'website', 'farcaster'] as const) {
    if (asString(socials[key], `socials.${key}`) !== handoff.socials[key]) {
      throw new Error(`Handoff socials.${key} differs from launch calldata`)
    }
  }
}

function asString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') throw new Error(`Decoded ${fieldName} is not a string`)
  return value
}

function asArray(value: unknown, fieldName: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Decoded ${fieldName} is malformed`)
  return value
}

function asAddress(value: unknown, fieldName: string): Address {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error(`Decoded ${fieldName} is not an address`)
  }
  return getAddress(value)
}

function asHex(value: unknown, fieldName: string): Hex {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error(`Decoded ${fieldName} is not bytes32`)
  }
  return value as Hex
}

function asBigInt(value: unknown, fieldName: string): bigint {
  if (typeof value !== 'bigint' && typeof value !== 'number' && typeof value !== 'string') {
    throw new Error(`Decoded ${fieldName} is not an integer`)
  }
  try {
    return BigInt(value)
  } catch {
    throw new Error(`Decoded ${fieldName} is not an integer`)
  }
}
