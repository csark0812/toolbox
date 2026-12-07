import assert from 'node:assert/strict'
import { test } from 'node:test'
import { statementLine } from '../src/statement.mjs'

test('each club night is £6.00', () => {
  assert.equal(
    statementLine({ name: 'Ann Jones', sessions: ['2026-11-03', '2026-11-10'] }),
    'Ann Jones: 2 nights £12.00',
  )
})

test('a member with no nights owes nothing', () => {
  assert.equal(statementLine({ name: 'Ann Jones', sessions: [] }), 'Ann Jones: 0 nights £0.00')
})
