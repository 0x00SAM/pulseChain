import test from 'node:test'
import assert from 'node:assert/strict'

import { runCoordinator } from '../src/coordinator.js'
import { readCoordinatorConfig, readHandoff } from '../src/io.js'
import { publicClient } from '../src/network.js'

const hasSignerEnvironment = Boolean(
  (process.env.ROBINHOOD_RPC_HTTP ?? process.env.ROBINHOOD_ALCHEMY_HTTP_1 ?? process.env.ROBINHOOD_HTTP_URL)
  && process.env.UNISWAP_SIGNER_BUYERA_PRIVATE_KEY
  && process.env.UNISWAP_SIGNER_BUYERB_PRIVATE_KEY
  && process.env.UNISWAP_SIGNER_BUYERC_PRIVATE_KEY
  && process.env.UNISWAP_SIGNER_BUYERD_PRIVATE_KEY,
)

test('replays multiple configured buyers in dry-run mode without sending', { skip: !hasSignerEnvironment }, async () => {
  const handoff = await readHandoff('test/fixtures/ptat-verified-handoff.json')
  const config = await readCoordinatorConfig('config/buyer-batch.json')
  const result = await runCoordinator({ client: publicClient(), handoff, config, confirmLive: false })
  assert.equal(result.status, 'completed')
  assert.equal(result.creatorGateCompleted, true)
  assert.deepEqual(result.buyers.map((buyer) => buyer.id), ['buyerA', 'buyerB', 'buyerC', 'buyerD'])
  assert.equal(result.buyers.every((buyer) => buyer.status === 'simulated'), true)
  assert.equal(result.buyers.every((buyer) => buyer.transaction === undefined), true)
  assert.equal(result.totalInputWei, '54600000000000000')
})
