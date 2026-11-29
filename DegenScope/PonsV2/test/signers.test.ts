import test from 'node:test'
import assert from 'node:assert/strict'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

import { normalizeSignerAlias, signerAccountForAlias, signerAddressForAlias } from '../src/signers.js'

test('normalizes safe signer aliases into environment suffixes', () => {
  assert.equal(normalizeSignerAlias('buyerA'), 'BUYERA')
  assert.equal(normalizeSignerAlias('buyer_a-1'), 'BUYER_A_1')
})

test('rejects unsafe signer aliases', () => {
  assert.throws(() => normalizeSignerAlias('buyer/a'))
  assert.throws(() => normalizeSignerAlias(' buyer'))
  assert.throws(() => normalizeSignerAlias(''))
})

test('derives a signer address from an environment-only ephemeral key', () => {
  const key = generatePrivateKey()
  process.env.PONS_V2_SIGNER_BUYERA_PRIVATE_KEY = key
  try {
    const expected = privateKeyToAccount(key).address
    assert.equal(signerAddressForAlias('buyerA'), expected)
    assert.equal(signerAccountForAlias('buyerA').address, expected)
  } finally {
    delete process.env.PONS_V2_SIGNER_BUYERA_PRIVATE_KEY
  }
})

test('missing signer key fails without exposing a key value', () => {
  assert.throws(() => signerAccountForAlias('missingSigner'), /PONS_V2_SIGNER_MISSINGSIGNER_PRIVATE_KEY/)
})

test('does not read shared Uniswap signer environment variables', () => {
  const key = generatePrivateKey()
  process.env.UNISWAP_SIGNER_MISSINGSIGNER_PRIVATE_KEY = key
  try {
    assert.throws(() => signerAccountForAlias('missingSigner'), /PONS_V2_SIGNER_MISSINGSIGNER_PRIVATE_KEY/)
  } finally {
    delete process.env.UNISWAP_SIGNER_MISSINGSIGNER_PRIVATE_KEY
  }
})
