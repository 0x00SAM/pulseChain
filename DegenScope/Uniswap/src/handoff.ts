import { getAddress, type Address, type Hex } from 'viem'
import { z } from 'zod'

import { getInstantLaunchPoolId, getInstantLaunchPoolKey, type V4PoolKey } from './sdk.js'
import { addressSchema, positiveIntegerStringSchema } from './network.js'

const hashSchema = z.string().regex(/^0x[0-9a-fA-F]{64}$/)
const poolKeySchema = z.object({
  currency0: addressSchema,
  currency1: addressSchema,
  fee: z.number().int().nonnegative(),
  tickSpacing: z.number().int(),
  hooks: addressSchema,
})

const creatorBuySchema = z.discriminatedUnion('mode', [
  z.object({
    status: z.literal('confirmed'),
    mode: z.literal('inLaunch'),
    transaction: hashSchema,
    amountInWei: positiveIntegerStringSchema,
  }),
  z.object({
    status: z.enum(['notStarted', 'confirmed']),
    mode: z.literal('postLaunch'),
    transaction: hashSchema.optional(),
    amountInWei: positiveIntegerStringSchema,
  }),
])

const handoffSchema = z.object({
  schemaVersion: z.literal(1),
  status: z.literal('verified'),
  chainId: z.literal(4663),
  token: addressSchema,
  poolId: hashSchema,
  poolKey: poolKeySchema,
  launchTransaction: hashSchema,
  launchBlock: positiveIntegerStringSchema,
  creator: addressSchema,
  creatorBuy: creatorBuySchema,
})

export type CreatorBuyHandoff = z.infer<typeof creatorBuySchema>
export type VerifiedLaunchHandoff = z.infer<typeof handoffSchema>

export function parseVerifiedLaunchHandoff(value: unknown): VerifiedLaunchHandoff {
  const handoff = handoffSchema.parse(value)
  assertHandoffStructure(handoff)
  return handoff
}

export function assertHandoffStructure(handoff: VerifiedLaunchHandoff): void {
  const token = getAddress(handoff.token)
  const expectedKey = getInstantLaunchPoolKey(token)
  const expectedPoolId = getInstantLaunchPoolId(token)
  if (handoff.poolId.toLowerCase() !== expectedPoolId.toLowerCase()) throw new Error('Handoff poolId does not match token')
  if (!samePoolKey(handoff.poolKey, expectedKey)) throw new Error('Handoff poolKey does not match token')
  if (getAddress(handoff.creator) === getAddress('0x0000000000000000000000000000000000000000')) throw new Error('Handoff creator cannot be zero')
  if (handoff.creatorBuy.mode === 'postLaunch' && handoff.creatorBuy.status === 'confirmed' && handoff.creatorBuy.transaction === undefined) {
    throw new Error('Confirmed post-launch creator buy requires a transaction hash')
  }
}

function samePoolKey(left: { currency0: string; currency1: string; fee: number; tickSpacing: number; hooks: string }, right: V4PoolKey): boolean {
  return left.currency0.toLowerCase() === right.currency0.toLowerCase()
    && left.currency1.toLowerCase() === right.currency1.toLowerCase()
    && left.fee === right.fee
    && left.tickSpacing === right.tickSpacing
    && left.hooks.toLowerCase() === right.hooks.toLowerCase()
}

export function buildVerifiedHandoff(params: {
  token: Address
  poolId: Hex
  poolKey: V4PoolKey
  launchHash: Hex
  launchBlock: bigint
  creator: Address
  creatorBuy: CreatorBuyHandoff
}): VerifiedLaunchHandoff {
  return parseVerifiedLaunchHandoff({
    schemaVersion: 1,
    status: 'verified',
    chainId: 4663,
    token: getAddress(params.token),
    poolId: params.poolId,
    poolKey: params.poolKey,
    launchTransaction: params.launchHash,
    launchBlock: params.launchBlock.toString(),
    creator: getAddress(params.creator),
    creatorBuy: params.creatorBuy,
  })
}
