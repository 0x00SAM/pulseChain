import { keccak256, stringToHex, type Hex } from 'viem'

export type FailureClass =
  | 'contract_error'
  | 'unknown_contract_error'
  | 'local_validation'
  | 'plan_expired'
  | 'tax_blocking'
  | 'phase_blocking'
  | 'nonce_failure'
  | 'rpc_failure'
  | 'broadcast_uncertainty'
  | 'receipt_failure'

export type ClassifiedFailure = {
  failureClass: FailureClass
  message: string
  contractError?: string
  revertData?: Hex
}

const CONTRACT_ERROR_SIGNATURES = [
  'AlreadyGraduated()',
  'AlreadyInitialized()',
  'AlreadySet()',
  'CombinedFeeTooHigh()',
  'CoreLpFeeMustBeZero()',
  'CurveFeeTooHigh()',
  'CreatorTaxTooHigh()',
  'CurveGraduated()',
  'CurveNotQuotable()',
  'ExemptionListTooLong()',
  'FeeTransferFailed()',
  'GraduationExecutorNotSet()',
  'GraduationSeedNotViable()',
  'GraduationStillViable()',
  'InvalidBasisPoints()',
  'InvalidFeePolicy()',
  'InvalidGraduationThreshold()',
  'InvalidLaunchConfigId()',
  'InvalidLaunchEconomics()',
  'InvalidPhantomQuote()',
  'InvalidSnipeTaxWindow()',
  'InvalidTickSpacing()',
  'InvalidTokenParams()',
  'LaunchConfigDisabled()',
  'LaunchEconomicsMismatch(bytes32,bytes32)',
  'LaunchFeeNotPaid()',
  'LaunchDeployerNotSet()',
  'LaunchDependenciesNotWired()',
  'MinimumOutputRequired()',
  'NativeValueMismatch(uint256,uint256)',
  'NotCreatorFeeRecipient()',
  'NotFactory()',
  'NotFeeSweepOperator()',
  'NotInitialized()',
  'NotLaunchForwarder()',
  'NotReadyToGraduate()',
  'NotWhitelisted()',
  'NothingToGraduate()',
  'OwnershipCannotBeRenounced()',
  'PairTokenEconomicsInvalid()',
  'PairTokenNotApproved()',
  'PairTokenValidationFailed()',
  'SlippageExceeded(uint256,uint256)',
  'SupplyTooHigh()',
  'SupplyTooLow()',
  'TokenNotFound()',
  'TransferFailed()',
  'UnexpectedNativeValue()',
  'WrongGraduationPhase()',
  'ZeroAddress()',
  'ZeroAmount()',
] as const

const CONTRACT_ERRORS = new Map<string, string>(CONTRACT_ERROR_SIGNATURES.map((signature) => {
  const selector = keccak256(stringToHex(signature)).slice(0, 10).toLowerCase()
  return [selector, signature.slice(0, signature.indexOf('('))]
}))

export function classifyFailure(error: unknown): ClassifiedFailure {
  const message = safeErrorMessage(error)
  const revertData = extractRevertData(error)
  if (revertData) {
    const contractError = CONTRACT_ERRORS.get(revertData.slice(0, 10).toLowerCase())
    return {
      failureClass: contractError ? 'contract_error' : 'unknown_contract_error',
      message,
      ...(contractError === undefined ? {} : { contractError }),
      revertData,
    }
  }
  if (/quoteFreshnessSeconds|plan expired|plan expiry/i.test(message)) {
    return { failureClass: 'plan_expired', message }
  }
  if (/zero.tax|currentSnipeTax|snipeTax|recipient tax/i.test(message)) {
    return { failureClass: 'tax_blocking', message }
  }
  if (/phase|graduat|sellable inventory|sellable allocation/i.test(message)) {
    return { failureClass: 'phase_blocking', message }
  }
  if (/nonce/i.test(message)) return { failureClass: 'nonce_failure', message }
  if (isRpcFailure(error)) return { failureClass: 'rpc_failure', message }
  return { failureClass: 'local_validation', message }
}

export function extractRevertData(error: unknown): Hex | undefined {
  const seen = new Set<object>()
  const visit = (value: unknown, depth: number): Hex | undefined => {
    if (depth > 8 || typeof value !== 'object' || value === null || seen.has(value)) return undefined
    seen.add(value)
    const record = value as Record<string, unknown>
    for (const key of ['data', 'raw', 'revertData', 'returnData']) {
      const candidate = record[key]
      if (typeof candidate === 'string' && /^0x(?:[0-9a-fA-F]{2}){4,}$/.test(candidate)) {
        return candidate as Hex
      }
    }
    for (const key of ['cause', 'error', 'originalError']) {
      const nested = visit(record[key], depth + 1)
      if (nested) return nested
    }
    return undefined
  }
  return visit(error, 0)
}

function isRpcFailure(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('name' in error)) return false
  const name = String((error as { name: unknown }).name)
  return /request|transport|timeout|network|fetch|rpc/i.test(name)
}

function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : 'unknown Pons execution failure'
  return message
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[redacted URL]')
    .replace(/\b(authorization|api[-_]?key|token|secret|private[-_]?key)(?:\s*[=:]\s*)[^\s,;]+/gi, '$1=[redacted]')
    .slice(0, 500)
}
