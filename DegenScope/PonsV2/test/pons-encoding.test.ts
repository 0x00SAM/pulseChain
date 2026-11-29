import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeFunctionData, getAddress, type Hex } from 'viem'

import {
  assertOnChainTokenMetadata,
  encodeLaunchCall,
  prepareBuyerCalldata,
} from '../src/launch-execution.js'
import { curveAbi, factoryAbi, launchAndBuyAbi } from '../src/pons-abi.js'
import { launchConfigSchema } from '../src/network.js'
import type { ResolvedBuyer } from '../src/preflight.js'

const zero = getAddress('0x0000000000000000000000000000000000000000')
const recipient = getAddress('0x1111111111111111111111111111111111111111')

test('launchAndBuy encoding binds configured launchConfigId and empty exemptions', () => {
  const config = launchConfigSchema.parse({
    launchConfigId: '7',
    name: 'Example',
    symbol: 'EX',
    metadata: {
      logo: 'ipfs://bafybeidsirxifhzkldpo6ihp6dnqbzeyb3bio322d2q6l7qagmvbunncwa',
      description: '',
      socials: { twitter: '', telegram: '', discord: '', website: '', farcaster: '' },
    },
    creatorFeeRecipient: recipient,
    creatorTaxBps: 0,
    buybackEnabled: false,
    salt: `0x${'01'.repeat(32)}`,
    coordinator: {
      enabled: true,
      creatorBuy: { amountWei: '1', slippageBps: 1000, recipient: 'self' },
    },
  })
  const data = encodeLaunchCall({
    config,
    tokenParams: {
      name: config.name,
      symbol: config.symbol,
      logo: config.metadata.logo,
      description: config.metadata.description,
      socials: config.metadata.socials,
      creatorFeeRecipient: recipient,
      creatorTaxBps: 0,
      buybackEnabled: false,
      expectedEconomics: `0x${'ab'.repeat(32)}`,
      salt: config.salt as Hex,
    },
    quoteIn: 1n,
    minTokensOut: 1n,
    recipient,
  })
  const decoded = decodeFunctionData({ abi: launchAndBuyAbi, data })

  assert.equal(decoded.functionName, 'launchAndBuy')
  assert.equal(decoded.args[1], 7n)
  assert.equal(decoded.args[2], zero)
  assert.equal(decoded.args[4], 1n)
  assert.deepEqual(decoded.args[6], [])
  assert.equal(factoryAbi.find((entry) => 'name' in entry && entry.name === 'getLaunchedToken')
    ?.outputs?.[0]?.components?.some((component: { name?: string }) => component.name === 'launchConfigId'), false)
})

test('secondary buy calldata carries fixed ETH input, positive minimum, and recipient', () => {
  const buyer = {
    id: 'buyerA',
    account: {} as ResolvedBuyer['account'],
    signer: recipient,
    recipient,
    amountWei: 14n,
    slippageBps: 9500,
  }
  const [prepared] = prepareBuyerCalldata([buyer])
  assert.ok(prepared)
  const decoded = decodeFunctionData({ abi: curveAbi, data: prepared.calldataTemplate })

  assert.equal(decoded.functionName, 'buy')
  assert.deepEqual(decoded.args, [14n, 1n, recipient])
})

test('validates on-chain logo and social metadata against launch calldata', () => {
  const tokenParams = {
    logo: 'ipfs://bafybeidsirxifhzkldpo6ihp6dnqbzeyb3bio322d2q6l7qagmvbunncwa',
    description: 'Example Pons launch',
    socials: {
      twitter: '',
      telegram: '',
      discord: '',
      website: 'https://example.com',
      farcaster: '',
    },
  }
  const onChain = [
    recipient,
    tokenParams.logo,
    tokenParams.description,
    Object.values(tokenParams.socials),
  ]

  assert.doesNotThrow(() => assertOnChainTokenMetadata(onChain, recipient, tokenParams))
  assert.throws(() => assertOnChainTokenMetadata([
    ...onChain.slice(0, 3),
    ['', '', '', 'https://wrong.example', ''],
  ], recipient, tokenParams), /socials\.website/)
})
