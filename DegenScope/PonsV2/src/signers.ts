import { privateKeyToAccount, type LocalAccount } from 'viem/accounts'
import type { Address, Hex } from 'viem'

export function normalizeSignerAlias(alias: string): string {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(alias)) {
    throw new Error('Signer alias must start with a letter and contain only letters, numbers, underscores, or hyphens')
  }
  return alias.toUpperCase().replaceAll('-', '_')
}

export function signerEnvironmentName(alias: string): string {
  return `PONS_V2_SIGNER_${normalizeSignerAlias(alias)}_PRIVATE_KEY`
}

export function signerAccountForAlias(alias: string): LocalAccount {
  const environmentName = signerEnvironmentName(alias)
  const key = process.env[environmentName]
  if (!key) throw new Error(`Missing signer environment variable: ${environmentName}`)
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error(`Invalid private key format in ${environmentName}`)
  return privateKeyToAccount(key as Hex)
}

export function signerAddressForAlias(alias: string): Address {
  return signerAccountForAlias(alias).address
}
