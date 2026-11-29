import test from 'node:test'
import assert from 'node:assert/strict'

import { coordinatorSchema, launchConfigSchema } from '../src/network.js'

const address = '0x1111111111111111111111111111111111111111'

test('accepts four unequal buyer inputs and high finite operator slippage', () => {
  const config = coordinatorSchema.parse({
    enabled: true,
    quoteFreshnessSeconds: 8,
    buyers: [
      { id: 'buyerA', signer: 'buyerA', amountWei: '14', slippageBps: 1000, recipient: 'self' },
      { id: 'buyerB', signer: 'buyerB', amountWei: '19', slippageBps: 2500, recipient: 'self' },
      { id: 'buyerC', signer: 'buyerC', amountWei: '13', slippageBps: 9000, recipient: 'self' },
      { id: 'buyerD', signer: 'buyerD', amountWei: '7', slippageBps: 9500, recipient: 'self' },
    ],
  })

  assert.deepEqual(config.buyers.map((buyer) => buyer.amountWei), ['14', '19', '13', '7'])
  assert.equal(config.buyers[2]?.slippageBps, 9000)
  assert.equal(config.quoteFreshnessSeconds, 8)
})

test('preserves the donor creator-buy defaults', () => {
  const config = coordinatorSchema.parse({ creatorBuy: { amountWei: '1' } })

  assert.equal(config.creatorBuy?.slippageBps, 1000)
  assert.equal(config.creatorBuy?.recipient, 'self')
})

test('rejects donor deadline fields and duplicate signer ownership', () => {
  assert.throws(() => coordinatorSchema.parse({
    buyers: [{ id: 'buyerA', signer: 'buyerA', amountWei: '1', slippageBps: 1000, recipient: 'self', deadlineSeconds: 10 }],
  }))
  assert.throws(() => coordinatorSchema.parse({
    buyers: [
      { id: 'buyerA', signer: 'buyerA', amountWei: '1', slippageBps: 1000, recipient: 'self' },
      { id: 'buyerB', signer: 'BUYERA', amountWei: '2', slippageBps: 1000, recipient: 'self' },
    ],
  }))
})

test('requires native Pons launch fields and enforces deployed metadata byte limits', () => {
  const config = launchConfigSchema.parse({
    launchConfigId: 0,
    name: 'Example',
    symbol: 'EX',
    metadata: {
      logo: 'ipfs://bafybeidsirxifhzkldpo6ihp6dnqbzeyb3bio322d2q6l7qagmvbunncwa',
      description: '',
      socials: { twitter: '', telegram: '', discord: '', website: '', farcaster: '' },
    },
    creatorFeeRecipient: address,
    creatorTaxBps: 0,
    buybackEnabled: false,
    salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true,
      creatorBuy: { amountWei: '1', slippageBps: 1000, recipient: 'self' },
      buyers: [{ id: 'buyerA', signer: 'buyerA', amountWei: '2', slippageBps: 1000, recipient: 'self' }],
    },
  })

  assert.equal(config.coordinator.creatorBuy?.slippageBps, 1000)
  assert.equal(config.coordinator.buyers[0]?.slippageBps, 1000)
  assert.equal(launchConfigSchema.parse({ ...config, symbol: 'é'.repeat(8) }).symbol, 'é'.repeat(8))
  assert.throws(() => launchConfigSchema.parse({ ...config, symbol: 'é'.repeat(9) }))
  assert.throws(() => launchConfigSchema.parse({ ...config, name: 'N'.repeat(65) }))
  assert.throws(() => launchConfigSchema.parse({
    ...config,
    metadata: { ...config.metadata, logo: `ipfs://b${'a'.repeat(505)}` },
  }))
  assert.throws(() => launchConfigSchema.parse({
    ...config,
    metadata: { ...config.metadata, description: 'D'.repeat(2_049) },
  }))
  assert.throws(() => launchConfigSchema.parse({
    ...config,
    metadata: {
      ...config.metadata,
      socials: { ...config.metadata.socials, twitter: `https://${'a'.repeat(249)}` },
    },
  }))
  assert.throws(() => launchConfigSchema.parse({ ...config, donorMode: true }))
  assert.throws(() => launchConfigSchema.parse({
    ...config,
    metadata: { ...config.metadata, logo: 'ipfs://missing-cid' },
  }))
  assert.throws(() => launchConfigSchema.parse({
    ...config,
    metadata: {
      ...config.metadata,
      socials: { ...config.metadata.socials, website: 'javascript:alert(1)' },
    },
  }))
})
