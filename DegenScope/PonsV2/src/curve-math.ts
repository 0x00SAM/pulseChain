export const BASIS_POINTS = 10_000n

export type CurveState = {
  quoteReserve: bigint
  tokenReserve: bigint
  sellableTokens: bigint
  feeBps: bigint
  creatorTaxBps: bigint
  snipeTaxBps: bigint
}

export type CurveBuyQuote = {
  requestedInput: bigint
  actualInput: bigint
  tokensOut: bigint
  refund: bigint
  baseFee: bigint
  creatorTax: bigint
  snipeTax: bigint
  clamped: boolean
}

export type BatchBuyerInput = {
  id: string
  amountWei: bigint
  slippageBps: number
}

export type PermutationResult = {
  order: readonly string[]
  fills: Readonly<Record<string, CurveBuyQuote>>
  violations: readonly string[]
}

export type BatchProof = {
  safe: boolean
  permutationCount: number
  worstOutputByBuyer: Readonly<Record<string, bigint>>
  orders: readonly PermutationResult[]
}

function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  if (numerator < 0n || denominator <= 0n) throw new Error('Invalid ceil division')
  return (numerator + denominator - 1n) / denominator
}

function amountOut(amountIn: bigint, reserveIn: bigint, reserveOut: bigint): bigint {
  if (amountIn <= 0n || reserveIn <= 0n || reserveOut <= 0n) {
    throw new Error('Insufficient curve input or reserves')
  }
  return amountIn * reserveOut / (reserveIn + amountIn)
}

function amountIn(amountOutValue: bigint, reserveIn: bigint, reserveOut: bigint): bigint {
  if (amountOutValue <= 0n || reserveIn <= 0n || reserveOut <= amountOutValue) {
    throw new Error('Insufficient curve liquidity for clamped fill')
  }
  return amountOutValue * reserveIn / (reserveOut - amountOutValue) + 1n
}

function checkedTaxBps(state: CurveState): bigint {
  for (const [name, value] of [
    ['feeBps', state.feeBps],
    ['creatorTaxBps', state.creatorTaxBps],
    ['snipeTaxBps', state.snipeTaxBps],
  ] as const) {
    if (value < 0n || value >= BASIS_POINTS) throw new Error(`Invalid ${name}`)
  }
  let snipeTaxBps = state.snipeTaxBps
  if (snipeTaxBps > 0n) {
    const maximum = BASIS_POINTS - state.feeBps - state.creatorTaxBps - 100n
    if (maximum < 0n) throw new Error('Combined curve taxes exceed the safe net input')
    if (snipeTaxBps > maximum) snipeTaxBps = maximum
  }
  if (state.feeBps + state.creatorTaxBps + snipeTaxBps >= BASIS_POINTS) {
    throw new Error('Combined curve taxes leave no buy input')
  }
  return snipeTaxBps
}

/** Reproduce Pons V2 exact-input buy rounding, clamping, fee, and refund order. */
export function quotePonsBuy(quoteIn: bigint, state: CurveState): CurveBuyQuote {
  if (quoteIn <= 0n) throw new Error('Buy input must be positive')
  if (state.quoteReserve <= 0n || state.tokenReserve <= 0n || state.sellableTokens <= 0n) {
    throw new Error('Curve has no executable buy liquidity')
  }
  const snipeTaxBps = checkedTaxBps(state)
  let spent = quoteIn
  let baseFee = spent * state.feeBps / BASIS_POINTS
  let creatorTax = spent * state.creatorTaxBps / BASIS_POINTS
  let snipeTax = spent * snipeTaxBps / BASIS_POINTS
  let tokensOut = amountOut(spent - baseFee - creatorTax - snipeTax, state.quoteReserve, state.tokenReserve)
  if (tokensOut === 0n) throw new Error('Pons buy rounds to zero tokens')
  const clamped = tokensOut > state.sellableTokens
  if (clamped) {
    tokensOut = state.sellableTokens
    const netForFill = amountIn(tokensOut, state.quoteReserve, state.tokenReserve)
    const allInBps = state.feeBps + state.creatorTaxBps + snipeTaxBps
    spent = ceilDiv(netForFill * BASIS_POINTS, BASIS_POINTS - allInBps)
    if (spent > quoteIn) spent = quoteIn
    baseFee = spent * state.feeBps / BASIS_POINTS
    creatorTax = spent * state.creatorTaxBps / BASIS_POINTS
    snipeTax = spent * snipeTaxBps / BASIS_POINTS
  }
  return {
    requestedInput: quoteIn,
    actualInput: spent,
    tokensOut,
    refund: quoteIn - spent,
    baseFee,
    creatorTax,
    snipeTax,
    clamped,
  }
}

export function minimumOutputForBps(amountOutValue: bigint, slippageBps: number): bigint {
  if (amountOutValue <= 0n) throw new Error('Quoted output must be positive')
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps >= 10_000) {
    throw new Error('slippageBps must be a finite integer below 10000')
  }
  const minimum = amountOutValue * BigInt(10_000 - slippageBps) / BASIS_POINTS
  if (minimum <= 0n) throw new Error('Slippage protection produced a zero minimum output')
  return minimum
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [items.slice()]
  const output: T[][] = []
  items.forEach((item, index) => {
    const rest = [...items.slice(0, index), ...items.slice(index + 1)]
    for (const tail of permutations(rest)) output.push([item, ...tail])
  })
  return output
}

/** Simulate each configured order from one snapshot and mutate reserves after every buy. */
export function proveBuyerBatch(
  initial: Omit<CurveState, 'snipeTaxBps'>,
  buyers: readonly BatchBuyerInput[],
): BatchProof {
  if (buyers.length < 1 || buyers.length > 4) throw new Error('Batch proof supports one to four buyers')
  const worstOutputByBuyer: Record<string, bigint> = {}
  for (const buyer of buyers) {
    if (buyer.amountWei <= 0n) throw new Error(`Buyer ${buyer.id} amount must be positive`)
    if (!Number.isInteger(buyer.slippageBps) || buyer.slippageBps < 0 || buyer.slippageBps >= 10_000) {
      throw new Error(`Buyer ${buyer.id} has invalid slippageBps`)
    }
  }
  const orders = permutations(buyers).map((order) => {
    let quoteReserve = initial.quoteReserve
    let tokenReserve = initial.tokenReserve
    let sellableTokens = initial.sellableTokens
    const fills: Record<string, CurveBuyQuote> = {}
    const violations: string[] = []
    for (const buyer of order) {
      if (sellableTokens <= 0n) {
        violations.push(`${buyer.id}: no sellable inventory before its turn`)
        break
      }
      const state: CurveState = {
        ...initial,
        quoteReserve,
        tokenReserve,
        sellableTokens,
        snipeTaxBps: 0n,
      }
      let fill: CurveBuyQuote
      try {
        fill = quotePonsBuy(buyer.amountWei, state)
      } catch (error) {
        violations.push(`${buyer.id}: quote failed: ${errorMessage(error)}`)
        break
      }
      fills[buyer.id] = fill
      if (fill.clamped || fill.actualInput !== fill.requestedInput || fill.refund !== 0n) {
        violations.push(`${buyer.id}: quote is clamped or partially filled`)
      }
      if (fill.tokensOut >= sellableTokens) {
        violations.push(`${buyer.id}: buy reaches the graduation allocation`)
      }
      quoteReserve += fill.actualInput - fill.baseFee - fill.creatorTax - fill.snipeTax
      tokenReserve -= fill.tokensOut
      sellableTokens -= fill.tokensOut
      if (sellableTokens <= 0n) violations.push(`${buyer.id}: buy exhausts sellable inventory`)
      if (quoteReserve <= 0n || tokenReserve <= 0n) violations.push(`${buyer.id}: invalid post-buy reserves`)
    }
    for (const [id, fill] of Object.entries(fills)) {
      const current = worstOutputByBuyer[id]
      worstOutputByBuyer[id] = current === undefined || fill.tokensOut < current
        ? fill.tokensOut
        : current
    }
    return { order: order.map((buyer) => buyer.id), fills, violations }
  })
  return {
    safe: orders.every((order) => order.violations.length === 0 && Object.keys(order.fills).length === buyers.length),
    permutationCount: orders.length,
    worstOutputByBuyer,
    orders,
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'unknown quote error'
}
