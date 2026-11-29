import test from 'node:test'
import assert from 'node:assert/strict'

import {
  minimumOutputForBps,
  proveBuyerBatch,
  quotePonsBuy,
} from '../src/curve-math.js'

const initial = {
  quoteReserve: 1_000_000_000_000_000_000n,
  tokenReserve: 1_000_000_000_000_000_000_000_000n,
  sellableTokens: 400_000_000_000_000_000_000_000n,
  feeBps: 100n,
  creatorTaxBps: 500n,
}

test('proves all 24 unequal-input buyer orders with mutable reserves', () => {
  const buyers = [
    { id: 'buyerA', amountWei: 10_000_000_000_000_000n, slippageBps: 1000 },
    { id: 'buyerB', amountWei: 30_000_000_000_000_000n, slippageBps: 2500 },
    { id: 'buyerC', amountWei: 20_000_000_000_000_000n, slippageBps: 500 },
    { id: 'buyerD', amountWei: 7_500_000_000_000_000n, slippageBps: 9500 },
  ]
  const proof = proveBuyerBatch(initial, buyers)

  assert.equal(new Set(buyers.map((buyer) => buyer.amountWei)).size, 4)
  assert.equal(proof.permutationCount, 24)
  assert.equal(proof.safe, true)
  for (const buyer of buyers) {
    const outputs = proof.orders.map((order) => order.fills[buyer.id]?.tokensOut)
    assert.ok(outputs.every((output) => output !== undefined))
    assert.equal(proof.worstOutputByBuyer[buyer.id], outputs.reduce(
      (lowest, output) => output !== undefined && output < lowest ? output : lowest,
      outputs[0] ?? 0n,
    ))
    assert.ok(new Set(outputs.map(String)).size > 1)
  }
})

test('exact buy math accounts for fees, sellable clamping, and buyer refund', () => {
  const quote = quotePonsBuy(2_000_000_000_000_000_000n, {
    ...initial,
    sellableTokens: 100_000_000_000_000_000_000_000n,
    snipeTaxBps: 0n,
  })

  assert.equal(quote.clamped, true)
  assert.equal(quote.tokensOut, 100_000_000_000_000_000_000_000n)
  assert.ok(quote.refund > 0n)
  assert.equal(quote.actualInput + quote.refund, quote.requestedInput)
  assert.equal(quote.baseFee, quote.actualInput * initial.feeBps / 10_000n)
  assert.equal(quote.creatorTax, quote.actualInput * initial.creatorTaxBps / 10_000n)
  assert.equal(quote.snipeTax, 0n)
})

test('rejects every ordering that reaches the graduation allocation', () => {
  const proof = proveBuyerBatch({
    ...initial,
    sellableTokens: 50_000_000_000_000_000_000_000n,
  }, [
    { id: 'buyerA', amountWei: 30_000_000_000_000_000n, slippageBps: 1000 },
    { id: 'buyerB', amountWei: 30_000_000_000_000_000n, slippageBps: 1000 },
  ])

  assert.equal(proof.permutationCount, 2)
  assert.equal(proof.safe, false)
  assert.ok(proof.orders.some((order) => order.violations.some((reason) => reason.includes('graduation'))))
})

test('keeps high finite slippage positive and rejects zero minimum output', () => {
  assert.equal(minimumOutputForBps(1_000_000_000_000n, 9500), 50_000_000_000n)
  assert.throws(() => minimumOutputForBps(1n, 9999), /zero minimum output/)
  assert.throws(() => minimumOutputForBps(1_000n, 10_000), /below 10000/)
})
