import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress } from 'viem'

import { parseVerifiedLaunchHandoff } from '../src/handoff.js'
import { NATIVE_PAIR_TOKEN, PONS_V2_FACTORY, PONS_V2_LAUNCH_AND_BUY } from '../src/network.js'

const handoff = {
  schemaVersion: 2,
  status: 'verified',
  chainId: 4663,
  factory: PONS_V2_FACTORY,
  launchAndBuyForwarder: PONS_V2_LAUNCH_AND_BUY,
  launchTransaction: `0x${'12'.repeat(32)}`,
  launchBlock: '28147228',
  launchBlockTimestamp: '1790313600',
  launchSender: getAddress('0x1111111111111111111111111111111111111111'),
  entrypoint: 'launch_and_buy',
  launchLogIndex: 2,
  salt: `0x${'34'.repeat(32)}`,
  name: 'Example',
  symbol: 'EX',
  logo: 'ipfs://example',
  description: '',
  socials: { twitter: '', telegram: '', discord: '', website: '', farcaster: '' },
  token: getAddress('0x2222222222222222222222222222222222222222'),
  curve: getAddress('0x3333333333333333333333333333333333333333'),
  deployer: getAddress('0x1111111111111111111111111111111111111111'),
  creatorFeeRecipient: getAddress('0x4444444444444444444444444444444444444444'),
  creatorBuyRecipient: getAddress('0x5555555555555555555555555555555555555555'),
  launchConfigId: '7',
  pairToken: NATIVE_PAIR_TOKEN,
  expectedEconomics: `0x${'56'.repeat(32)}`,
  creatorRequestedQuoteInput: '100',
  creatorConfiguredMinimumOutput: '50',
  creatorActualQuoteInput: '100',
  creatorTokensReceived: '70',
  creatorRefund: '0',
  creatorBaseFee: '0',
  creatorTax: '0',
  creatorTaxBps: '0',
  buybackEnabled: false,
  creatorSnipeTax: '0',
  declaredSnipeTaxExemptions: [],
  snipeTaxStartBps: '9900',
  snipeTaxSeconds: '3',
  phase: 0,
  graduationThreshold: '1000000',
  verificationTimestamp: '2026-09-25T12:00:00.000Z',
} as const

test('parses a native launch handoff with event-authoritative launchConfigId', () => {
  const parsed = parseVerifiedLaunchHandoff(handoff)
  assert.equal(parsed.launchConfigId, '7')
  assert.equal(parsed.pairToken, NATIVE_PAIR_TOKEN)
  assert.equal(parsed.creatorActualQuoteInput, '100')
  assert.equal(parsed.creatorRefund, '0')
})

test('rejects donor pool identity and inconsistent creator fill fields', () => {
  assert.throws(() => parseVerifiedLaunchHandoff({ ...handoff, poolId: `0x${'ab'.repeat(32)}` }))
  assert.throws(() => parseVerifiedLaunchHandoff({ ...handoff, creatorRefund: '1' }))
})
