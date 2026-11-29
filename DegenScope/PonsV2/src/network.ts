import {
  createPublicClient,
  getAddress,
  http,
  type Address,
  type Hex,
  type PublicClient,
} from 'viem'
import { z } from 'zod'

export const ROBINHOOD_CHAIN_ID = 4663
export const ROBINHOOD_CHAIN = {
  id: ROBINHOOD_CHAIN_ID,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [] } },
} as const

export const PONS_V2_FACTORY = getAddress('0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e')
export const PONS_V2_LAUNCH_AND_BUY = getAddress('0xe33E9E479dF8802cb0866d5d05258bEc4cF62948')
export const NATIVE_PAIR_TOKEN = getAddress('0x0000000000000000000000000000000000000000')
export const PONS_V2_RUNTIME_HASHES = {
  [PONS_V2_FACTORY]: '0x89a27da6f703e0a7cdd4f233e7cb57604ff75b164530962d3ff7cf8483a67d84',
  [PONS_V2_LAUNCH_AND_BUY]: '0xed9065184519eaa24a22c2556403d5d8bbb230ff94dbc5c414cf5028e20e52e7',
} as const satisfies Readonly<Record<Address, Hex>>

const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/)
const bytes32Schema = z.string().regex(/^0x[0-9a-fA-F]{64}$/)
const positiveIntegerStringSchema = z.string().regex(/^[1-9][0-9]*$/)
const PONS_METADATA_BYTE_LIMITS = {
  name: 64,
  symbol: 16,
  logo: 512,
  description: 2_048,
  social: 256,
} as const
const launchConfigIdSchema = z.union([
  z.number().int().nonnegative().safe(),
  z.string().regex(/^(0|[1-9][0-9]*)$/),
])
const signerAliasSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,31}$/)
const recipientSchema = z.union([z.literal('self'), addressSchema])
const socialLinkSchema = z.string().refine((value) => value === '' || isHttpsUrl(value), {
  message: 'Social links must be empty or absolute HTTPS URLs',
}).refine((value) => isWithinUtf8ByteLimit(value, PONS_METADATA_BYTE_LIMITS.social), {
  message: 'Social links must be at most 256 UTF-8 bytes',
})

const socialsSchema = z.object({
  twitter: socialLinkSchema.default(''),
  telegram: socialLinkSchema.default(''),
  discord: socialLinkSchema.default(''),
  website: socialLinkSchema.default(''),
  farcaster: socialLinkSchema.default(''),
})

const buyerSchema = z.object({
  id: z.string().min(1).max(64),
  signer: signerAliasSchema,
  amountWei: positiveIntegerStringSchema,
  slippageBps: z.number().int().min(0).max(9_999),
  recipient: recipientSchema,
}).strict()

const creatorBuySchema = z.object({
  amountWei: positiveIntegerStringSchema,
  slippageBps: z.number().int().min(0).max(9_999).default(1_000),
  recipient: recipientSchema.default('self'),
}).strict()

export const coordinatorSchema = z.object({
  enabled: z.boolean().default(true),
  handoffOut: z.string().min(1).optional(),
  taxWaitOverrideSeconds: z.number().int().min(1).max(120).optional(),
  quoteFreshnessSeconds: z.number().int().min(1).max(120).default(120),
  creatorBuy: creatorBuySchema.optional(),
  buyers: z.array(buyerSchema).default([]),
}).strict().superRefine((value, ctx) => {
  const ids = new Set<string>()
  const signers = new Set<string>()
  for (const [index, buyer] of value.buyers.entries()) {
    if (ids.has(buyer.id)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'id'], message: 'Buyer id must be unique' })
    }
    if (signers.has(buyer.signer.toLowerCase())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'signer'], message: 'Buyer signer must be unique' })
    }
    ids.add(buyer.id)
    signers.add(buyer.signer.toLowerCase())
    if (buyer.recipient !== 'self' && buyer.recipient.toLowerCase() === NATIVE_PAIR_TOKEN.toLowerCase()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['buyers', index, 'recipient'], message: 'Buyer recipient cannot be zero' })
    }
  }
})

export const launchConfigSchema = z.object({
  launchConfigId: launchConfigIdSchema,
  name: z.string().min(1).refine(
    (value) => isWithinUtf8ByteLimit(value, PONS_METADATA_BYTE_LIMITS.name),
    { message: 'Name must be at most 64 UTF-8 bytes' },
  ),
  symbol: z.string().min(1).refine(
    (value) => isWithinUtf8ByteLimit(value, PONS_METADATA_BYTE_LIMITS.symbol),
    { message: 'Symbol must be at most 16 UTF-8 bytes' },
  ),
  metadata: z.object({
    logo: z.string().refine(isSupportedLogoUri, {
      message: 'Logo must be an IPFS URI with a valid content identifier',
    }).refine((value) => isWithinUtf8ByteLimit(value, PONS_METADATA_BYTE_LIMITS.logo), {
      message: 'Logo URI must be at most 512 UTF-8 bytes',
    }),
    description: z.string().refine(
      (value) => isWithinUtf8ByteLimit(value, PONS_METADATA_BYTE_LIMITS.description),
      { message: 'Description must be at most 2048 UTF-8 bytes' },
    ),
    socials: socialsSchema,
    extraData: z.string().regex(/^0x([0-9a-fA-F]{2})*$/).optional(),
  }),
  creatorFeeRecipient: addressSchema,
  creatorTaxBps: z.number().int().min(0).max(10_000),
  buybackEnabled: z.boolean(),
  salt: bytes32Schema,
  coordinator: coordinatorSchema,
}).strict().superRefine((value, ctx) => {
  if (value.creatorFeeRecipient.toLowerCase() === NATIVE_PAIR_TOKEN.toLowerCase()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['creatorFeeRecipient'], message: 'Creator fee recipient cannot be zero' })
  }
  if (value.coordinator.enabled && value.coordinator.creatorBuy === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['coordinator', 'creatorBuy'], message: 'Coordinated launch requires an in-launch creator buy' })
  }
  if (value.coordinator.creatorBuy?.recipient !== undefined && value.coordinator.creatorBuy.recipient !== 'self'
      && value.coordinator.creatorBuy.recipient.toLowerCase() === NATIVE_PAIR_TOKEN.toLowerCase()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['coordinator', 'creatorBuy', 'recipient'], message: 'Creator buy recipient cannot be zero' })
  }
})

export type CoordinatorConfig = z.infer<typeof coordinatorSchema>
export type LaunchConfig = z.infer<typeof launchConfigSchema>
export type BuyerConfig = CoordinatorConfig['buyers'][number]
export type CreatorBuyConfig = NonNullable<CoordinatorConfig['creatorBuy']>

export function rpcUrl(): string {
  const value = process.env.ROBINHOOD_RPC_HTTP
    ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1
    ?? process.env.ROBINHOOD_HTTP_URL
    ?? process.env.ROBINHOOD_HTTP_URL2
  if (!value) throw new Error('A Robinhood HTTP RPC environment variable is required')
  return value
}

export function optionalWssUrl(): string | undefined {
  return process.env.ROBINHOOD_RPC_WSS
    ?? process.env.ROBINHOOD_WSS_URL
    ?? process.env.ROBINHOOD_WSS_URL2
    ?? process.env.ROBINHOOD_WSS_URL3
}

export function publicClient(): PublicClient {
  return createPublicClient({ chain: ROBINHOOD_CHAIN, transport: http(rpcUrl()) })
}

export function requiredAddress(value: string): Address {
  return getAddress(addressSchema.parse(value))
}

function isSupportedLogoUri(value: string): boolean {
  try {
    ipfsCidFromLogoUri(value)
    return true
  } catch {
    return false
  }
}

export function ipfsCidFromLogoUri(value: string): string {
  if (!value.startsWith('ipfs://')) throw new Error('Logo URI must use ipfs://')
  const cid = value.slice('ipfs://'.length)
  if (!/^b[a-z2-7]{20,}$/i.test(cid) && !/^Qm[1-9A-HJ-NP-Za-km-z]{44}$/.test(cid)) {
    throw new Error('Logo URI must contain a valid IPFS CID')
  }
  return cid
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
      && new URL(value).hostname.length > 0
  } catch {
    return false
  }
}

function isWithinUtf8ByteLimit(value: string, maxBytes: number): boolean {
  return Buffer.byteLength(value, 'utf8') <= maxBytes
}

export function launchConfigId(value: LaunchConfig['launchConfigId']): bigint {
  return BigInt(value)
}

export async function assertRobinhood(client: PublicClient): Promise<void> {
  const chainId = await client.getChainId()
  if (chainId !== ROBINHOOD_CHAIN_ID) {
    throw new Error(`Wrong chain: expected ${ROBINHOOD_CHAIN_ID}, got ${chainId}`)
  }
}
