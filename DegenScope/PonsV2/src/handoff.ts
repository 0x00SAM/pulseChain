import { getAddress } from 'viem'
import { z } from 'zod'

import {
  NATIVE_PAIR_TOKEN,
  PONS_V2_FACTORY,
  PONS_V2_LAUNCH_AND_BUY,
  ROBINHOOD_CHAIN_ID,
} from './network.js'

const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/)
const hashSchema = z.string().regex(/^0x[0-9a-fA-F]{64}$/)
const positiveIntegerStringSchema = z.string().regex(/^[1-9][0-9]*$/)
const nonNegativeIntegerStringSchema = z.string().regex(/^(0|[1-9][0-9]*)$/)

const handoffSchema = z.object({
  schemaVersion: z.literal(2),
  status: z.literal('verified'),
  chainId: z.literal(ROBINHOOD_CHAIN_ID),
  factory: addressSchema,
  launchAndBuyForwarder: addressSchema,
  launchTransaction: hashSchema,
  launchBlock: positiveIntegerStringSchema,
  launchBlockTimestamp: positiveIntegerStringSchema,
  launchSender: addressSchema,
  entrypoint: z.literal('launch_and_buy'),
  launchLogIndex: z.number().int().nonnegative(),
  salt: hashSchema,
  name: z.string(),
  symbol: z.string(),
  logo: z.string(),
  description: z.string(),
  socials: z.object({
    twitter: z.string(),
    telegram: z.string(),
    discord: z.string(),
    website: z.string(),
    farcaster: z.string(),
  }),
  token: addressSchema,
  curve: addressSchema,
  deployer: addressSchema,
  creatorFeeRecipient: addressSchema,
  creatorBuyRecipient: addressSchema,
  launchConfigId: nonNegativeIntegerStringSchema,
  pairToken: z.literal(NATIVE_PAIR_TOKEN),
  expectedEconomics: hashSchema,
  creatorRequestedQuoteInput: positiveIntegerStringSchema,
  creatorConfiguredMinimumOutput: positiveIntegerStringSchema,
  creatorActualQuoteInput: positiveIntegerStringSchema,
  creatorTokensReceived: positiveIntegerStringSchema,
  creatorRefund: nonNegativeIntegerStringSchema,
  creatorBaseFee: nonNegativeIntegerStringSchema,
  creatorTax: nonNegativeIntegerStringSchema,
  creatorTaxBps: nonNegativeIntegerStringSchema,
  buybackEnabled: z.boolean(),
  creatorSnipeTax: nonNegativeIntegerStringSchema,
  declaredSnipeTaxExemptions: z.array(z.never()).length(0),
  snipeTaxStartBps: nonNegativeIntegerStringSchema,
  snipeTaxSeconds: positiveIntegerStringSchema,
  phase: z.literal(0),
  graduationThreshold: positiveIntegerStringSchema,
  verificationTimestamp: z.string().datetime({ offset: true }),
}).strict()

export type VerifiedLaunchHandoff = z.infer<typeof handoffSchema>

export function parseVerifiedLaunchHandoff(value: unknown): VerifiedLaunchHandoff {
  const handoff = handoffSchema.parse(value)
  assertHandoffStructure(handoff)
  return handoff
}

export function assertHandoffStructure(handoff: VerifiedLaunchHandoff): void {
  if (getAddress(handoff.factory) !== PONS_V2_FACTORY) throw new Error('Handoff factory mismatch')
  if (getAddress(handoff.launchAndBuyForwarder) !== PONS_V2_LAUNCH_AND_BUY) {
    throw new Error('Handoff launch-and-buy forwarder mismatch')
  }
  if (getAddress(handoff.deployer) !== getAddress(handoff.launchSender)) {
    throw new Error('Handoff deployer does not match launch sender')
  }
  if (getAddress(handoff.pairToken) !== NATIVE_PAIR_TOKEN) {
    throw new Error('Handoff is not a native ETH launch')
  }
  if (BigInt(handoff.creatorActualQuoteInput) + BigInt(handoff.creatorRefund)
      !== BigInt(handoff.creatorRequestedQuoteInput)) {
    throw new Error('Handoff creator input and refund do not reconcile')
  }
}
