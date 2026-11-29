import { createPublicClient, http, type Address, type Hex, type PublicClient } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { z } from 'zod'

export const ROBINHOOD_CHAIN_ID = 4663
export const ROBINHOOD_CHAIN = {
  id: ROBINHOOD_CHAIN_ID,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  // Deliberately empty: callers must provide Chainstack, Alchemy, or another
  // operator-supplied RPC through the environment; no public fallback exists.
  rpcUrls: { default: { http: [] } },
} as const

export const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/)
const hex32Schema = z.string().regex(/^0x[0-9a-fA-F]{64}$/)
export const positiveIntegerStringSchema = z.string().regex(/^[1-9][0-9]*$/)
export const signerAliasSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,31}$/)
export const deadlineSchema = z.number().int().min(30).max(86_400)
const metadataSchema = z.object({
  description: z.string(),
  website: z.string(),
  image: z.string(),
  extraData: z.string().regex(/^0x([0-9a-fA-F]{2})*$/),
})

const buyerSchema = z.object({
  id: z.string().min(1).max(64),
  signer: signerAliasSchema,
  amountWei: positiveIntegerStringSchema,
  slippageBps: z.number().int().min(0).max(9_999),
  recipient: z.union([z.literal('self'), addressSchema]),
  deadlineSeconds: deadlineSchema,
})

export const coordinatorSchema = z.object({
  enabled: z.boolean().default(true),
  handoffOut: z.string().min(1).optional(),
  creatorBuy: z.object({
    mode: z.enum(['inLaunch', 'postLaunch']),
    amountWei: positiveIntegerStringSchema.optional(),
    signer: signerAliasSchema.optional(),
    slippageBps: z.number().int().min(0).max(9_999).default(1_000),
    recipient: z.union([z.literal('self'), addressSchema]).default('self'),
    deadlineSeconds: deadlineSchema.default(120),
  }),
  buyers: z.array(buyerSchema).default([]),
  abortSecondaryOnCreatorFailure: z.boolean().default(true),
}).superRefine((value, ctx) => {
  const ids = new Set<string>()
  const signers = new Set<string>()
  for (const [index, buyer] of value.buyers.entries()) {
    if (ids.has(buyer.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'id'], message: 'Buyer id must be unique' })
    ids.add(buyer.id)
    const signer = buyer.signer.toLowerCase()
    if (signers.has(signer)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'signer'], message: 'Signer alias must be unique' })
    signers.add(signer)
    if (buyer.recipient !== 'self' && buyer.recipient.toLowerCase() === '0x0000000000000000000000000000000000000000') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'recipient'], message: 'Buyer recipient cannot be zero' })
    }
  }
  if (value.creatorBuy.mode === 'inLaunch') {
    if (value.creatorBuy.amountWei !== undefined || value.creatorBuy.signer !== undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['creatorBuy'], message: 'inLaunch creator buy must not set amountWei or signer' })
    }
  } else {
    if (value.creatorBuy.amountWei === undefined || value.creatorBuy.signer === undefined) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['creatorBuy'], message: 'postLaunch creator buy requires amountWei and signer' })
    }
    if (value.creatorBuy.signer !== undefined && signers.has(value.creatorBuy.signer.toLowerCase())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['creatorBuy', 'signer'], message: 'Creator signer must not duplicate a buyer signer' })
    }
  }
})

export const launchConfigSchema = z.object({
  name: z.string().min(1).max(100),
  symbol: z.string().min(1).max(32),
  metadata: metadataSchema,
  creatorFeesEnabled: z.boolean(),
  feeBeneficiary: addressSchema.optional(),
  salt: hex32Schema,
  atomicBuy: z.object({
    enabled: z.literal(true),
    ethAmount: positiveIntegerStringSchema,
    recipient: addressSchema,
    slippageBps: z.number().int().min(0).max(9_999),
    deadlineSeconds: z.number().int().min(30).max(86_400),
  }).optional(),
  coordinator: coordinatorSchema.optional(),
}).superRefine((value, ctx) => {
  if (value.creatorFeesEnabled && value.feeBeneficiary === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['feeBeneficiary'], message: 'Required when creator fees are enabled' })
  }
  if (!value.creatorFeesEnabled && value.feeBeneficiary !== undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['feeBeneficiary'], message: 'Omit when creator fees are disabled' })
  }
  if (value.atomicBuy?.recipient.toLowerCase() === '0x0000000000000000000000000000000000000000') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['atomicBuy', 'recipient'], message: 'Atomic buy recipient cannot be zero' })
  }
})

export type LaunchConfig = z.infer<typeof launchConfigSchema>
export type CoordinatorConfig = z.infer<typeof coordinatorSchema>

export function rpcUrl(): string {
  const value = process.env.ROBINHOOD_RPC_HTTP ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1 ?? process.env.ROBINHOOD_HTTP_URL
  if (!value) throw new Error('ROBINHOOD_RPC_HTTP (or an existing Robinhood RPC variable) is required')
  return value
}

export function publicClient(): PublicClient {
  return createPublicClient({ chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
}

export function requiredAddress(value: string): Address {
  return addressSchema.parse(value) as Address
}

export function requiredHex(value: string): Hex {
  return value as Hex
}

export function deployerAddress(): Address {
  const value = process.env.DEPLOYER_ADDRESS
  if (value) return requiredAddress(value)
  const key = process.env.PRIVATE_KEY ?? process.env.ROBINHOOD_TRADING_PRIVATE_KEY
  if (key) return privateKeyToAccount(key as Hex).address
  throw new Error('DEPLOYER_ADDRESS is required when no execution key is configured')
}

export function signerAccount() {
  const value = process.env.PRIVATE_KEY ?? process.env.ROBINHOOD_TRADING_PRIVATE_KEY
  if (!value) throw new Error('PRIVATE_KEY is required for execution')
  return privateKeyToAccount(value as Hex)
}

export async function assertRobinhood(client: PublicClient): Promise<void> {
  const chainId = await client.getChainId()
  if (chainId !== ROBINHOOD_CHAIN_ID) throw new Error(`Wrong chain: expected ${ROBINHOOD_CHAIN_ID}, got ${chainId}`)
}

export async function assertContract(client: PublicClient, address: Address, label: string): Promise<void> {
  const code = await client.getBytecode({ address })
  if (!code || code === '0x') throw new Error(`${label} has no runtime bytecode at ${address}`)
}
