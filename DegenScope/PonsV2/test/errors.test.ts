import test from 'node:test'
import assert from 'node:assert/strict'
import { keccak256, stringToHex } from 'viem'

import { classifyFailure, extractRevertData } from '../src/errors.js'

test('classifies known and unknown Pons custom error selectors separately', () => {
  const known = `${keccak256(stringToHex('CurveGraduated()')).slice(0, 10)}0000` as const
  const unknown = '0xdeadbeef' as const

  assert.equal(classifyFailure({ data: known }).failureClass, 'contract_error')
  assert.equal(classifyFailure({ data: known }).contractError, 'CurveGraduated')
  assert.equal(classifyFailure({ cause: { returnData: unknown } }).failureClass, 'unknown_contract_error')
  assert.equal(extractRevertData({ cause: { returnData: unknown } }), unknown)
})

test('keeps tax, phase, and RPC failures distinct and redacts error messages', () => {
  assert.equal(classifyFailure(new Error('recipient tax is still nonzero')).failureClass, 'tax_blocking')
  assert.equal(classifyFailure(new Error('CurveGraduated after snapshot')).failureClass, 'phase_blocking')
  assert.equal(classifyFailure(Object.assign(new Error('request timeout'), { name: 'HttpRequestError' })).failureClass, 'rpc_failure')

  const failure = classifyFailure(new Error('RPC failed https://host.test/path?api_key=hidden'))
  assert.equal(failure.message.includes('hidden'), false)
  assert.equal(failure.message.includes('[redacted URL]'), true)
})
