import test from 'node:test'
import assert from 'node:assert/strict'
import { getAddress } from 'viem'

import { launchConfigSchema } from '../src/network.js'
import { parseVerifiedLaunchHandoff } from '../src/handoff.js'
import { getInstantLaunchPoolId, getInstantLaunchPoolKey } from '../src/sdk.js'

const token = getAddress('0x6C28CEeb1D3f344416cBa1D20fE3BcC842d40C9C')
const handoff = {
  schemaVersion: 1,
  status: 'verified',
  chainId: 4663,
  token,
  poolId: getInstantLaunchPoolId(token),
  poolKey: getInstantLaunchPoolKey(token),
  launchTransaction: '0x24352e7d600c19b7d8005a96cdcfb0aab14120b952c22722c091f0c053875107',
  launchBlock: '28147228',
  creator: getAddress('0x64B0644a37723Dd17117472e6aa34D48682677a4'),
  creatorBuy: {
    status: 'confirmed',
    mode: 'inLaunch',
    transaction: '0x24352e7d600c19b7d8005a96cdcfb0aab14120b952c22722c091f0c053875107',
    amountInWei: '100000000000000',
  },
}

test('accepts fixed ETH amounts and signer aliases for multiple buyers', () => {
  const config = launchConfigSchema.parse({
    name: 'Example',
    symbol: 'EX',
    metadata: { description: '', website: '', image: '', extraData: '0x' },
    creatorFeesEnabled: false,
    salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true,
      creatorBuy: { mode: 'inLaunch' },
      buyers: [
        { id: 'buyerA', signer: 'buyerA', amountWei: '100000000000000', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
        { id: 'buyerB', signer: 'buyerB', amountWei: '50000000000000', slippageBps: 50, recipient: 'self', deadlineSeconds: 120 },
      ],
      abortSecondaryOnCreatorFailure: true,
    },
  })
  assert.equal(config.coordinator?.buyers[0]?.amountWei, '100000000000000')
})

test('rejects duplicate buyer IDs and signer aliases', () => {
  const invalid = {
    name: 'Example',
    symbol: 'EX',
    metadata: { description: '', website: '', image: '', extraData: '0x' },
    creatorFeesEnabled: false,
    salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true,
      creatorBuy: { mode: 'inLaunch' },
      abortSecondaryOnCreatorFailure: true,
      buyers: [
        { id: 'buyerA', signer: 'buyerA', amountWei: '1', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
        { id: 'buyerA', signer: 'buyerA', amountWei: '2', slippageBps: 100, recipient: 'self', deadlineSeconds: 120 },
      ],
    },
  }
  assert.throws(() => launchConfigSchema.parse(invalid))
})

test('parses a verified launch handoff with internally consistent pool identity', () => {
  const parsed = parseVerifiedLaunchHandoff(handoff)
  assert.equal(parsed.token, token)
  assert.equal(parsed.poolId, getInstantLaunchPoolId(token))
  assert.equal(parsed.creatorBuy.mode, 'inLaunch')
})

test('rejects an unverified or wrong-chain handoff', () => {
  assert.throws(() => parseVerifiedLaunchHandoff({ ...handoff, status: 'pending' }))
  assert.throws(() => parseVerifiedLaunchHandoff({ ...handoff, chainId: 1 }))
})
