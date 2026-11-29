import test from 'node:test'
import assert from 'node:assert/strict'

import { assertAutomaticCoordinatorArgs, assertManualCoordinatorArgs } from '../src/coordinator-cli.js'

test('automatic coordinator requires a launch config', () => {
  assert.doesNotThrow(() => assertAutomaticCoordinatorArgs({ config: 'config/launch.json' }))
  assert.throws(() => assertAutomaticCoordinatorArgs({}))
})

test('manual coordinator requires handoff and buyer config', () => {
  assert.doesNotThrow(() => assertManualCoordinatorArgs({ handoff: 'handoff.json', config: 'buyers.json' }))
  assert.throws(() => assertManualCoordinatorArgs({ handoff: 'handoff.json' }))
  assert.throws(() => assertManualCoordinatorArgs({ config: 'buyers.json' }))
})

test('live execution requires explicit confirmation', () => {
  assert.doesNotThrow(() => assertManualCoordinatorArgs({ handoff: 'handoff.json', config: 'buyers.json', confirmLive: false }))
  assert.doesNotThrow(() => assertManualCoordinatorArgs({ handoff: 'handoff.json', config: 'buyers.json', confirmLive: true }))
})
