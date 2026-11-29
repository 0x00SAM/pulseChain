import { createRequire } from 'node:module'
import {
  INSTANT_LAUNCH_INITIAL_TICK,
  INSTANT_LAUNCH_MIN_LAUNCH_TICK,
  INSTANT_LAUNCH_POOL_LP_FEE,
  INSTANT_LAUNCH_TOTAL_SUPPLY_RAW,
} from './sdk.js'

const require = createRequire(import.meta.url)
const v3 = require('@uniswap/v3-sdk') as typeof import('@uniswap/v3-sdk')
type JsbiValue = ReturnType<typeof v3.TickMath.getSqrtRatioAtTick>
const JSBI = require('jsbi') as { BigInt(value: string | number): JsbiValue }

const Q96 = 1n << 96n

export interface InstantLaunchBuyQuote {
  readonly initialTick: number
  readonly initialSqrtPriceX96: bigint
  readonly floorSqrtPriceX96: bigint
  readonly positionLiquidity: bigint
  readonly amountIn: bigint
  readonly amountOut: bigint
  readonly feeAmount: bigint
}

/**
 * Reproduces the official InstantLaunchStrategy's one-range ETH input math.
 * The pool is uninitialized before launch, so this is the safe pre-launch
 * alternative to a Quoter call. All arithmetic follows Uniswap's integer
 * rounding rules through the official v3 SDK implementation.
 */
export function calculateInstantLaunchBuy(params: {
  exactAmountIn: bigint
  initialTick?: number
}): InstantLaunchBuyQuote {
  const initialTick = params.initialTick ?? INSTANT_LAUNCH_INITIAL_TICK
  if (!Number.isInteger(initialTick)) throw new Error('initialTick must be an integer')
  if (initialTick <= INSTANT_LAUNCH_MIN_LAUNCH_TICK) throw new Error('initialTick must exceed the launch floor')
  if (params.exactAmountIn <= 0n) throw new Error('exactAmountIn must be positive')

  const initialSqrtPriceX96 = v3.TickMath.getSqrtRatioAtTick(initialTick)
  const floorSqrtPriceX96 = v3.TickMath.getSqrtRatioAtTick(INSTANT_LAUNCH_MIN_LAUNCH_TICK)
  const initial = BigInt(initialSqrtPriceX96.toString())
  const floor = BigInt(floorSqrtPriceX96.toString())
  const positionLiquidity = (INSTANT_LAUNCH_TOTAL_SUPPLY_RAW * Q96) / (initial - floor)
  if (positionLiquidity <= 0n || positionLiquidity >= 1n << 128n) {
    throw new Error('Derived position liquidity is outside uint128')
  }

  const [next, amountIn, amountOut, feeAmount] = v3.SwapMath.computeSwapStep(
    initialSqrtPriceX96,
    floorSqrtPriceX96,
    JSBI.BigInt(positionLiquidity.toString()),
    JSBI.BigInt(params.exactAmountIn.toString()),
    JSBI.BigInt(INSTANT_LAUNCH_POOL_LP_FEE),
  )
  const result = {
    initialTick,
    initialSqrtPriceX96: initial,
    floorSqrtPriceX96: floor,
    positionLiquidity,
    amountIn: BigInt(amountIn.toString()),
    amountOut: BigInt(amountOut.toString()),
    feeAmount: BigInt(feeAmount.toString()),
  }
  if (next.toString() === '0' || result.amountOut <= 0n) throw new Error('Deterministic Instant Launch quote is zero')
  return result
}

export function calculateInstantLaunchBuyOutput(params: { exactAmountIn: bigint; initialTick?: number }): bigint {
  return calculateInstantLaunchBuy(params).amountOut
}

export function applySlippageBps(amountOut: bigint, slippageBps: number): bigint {
  if (amountOut <= 0n) throw new Error('amountOut must be positive')
  if (!Number.isInteger(slippageBps) || slippageBps < 0 || slippageBps >= 10_000) {
    throw new Error('slippageBps must be an integer from 0 through 9999')
  }
  return (amountOut * BigInt(10_000 - slippageBps)) / 10_000n
}
