import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysLate, dueDate, finePence } from '../src/loans.mjs'

test('a loan is due back after the loan period', () => {
  assert.equal(dueDate('2026-11-07', 7), '2026-11-14')
  assert.equal(dueDate('2026-11-28', 3), '2026-12-01')
})

test('a tool returned before its due date is not late', () => {
  assert.equal(daysLate('2026-11-14', '2026-11-10'), 0)
  assert.equal(finePence('2026-11-14', '2026-11-10'), 0)
})

test('fines stop at £5', () => {
  assert.equal(finePence('2026-10-01', '2026-11-01'), 500)
})
