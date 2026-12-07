import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysLate, fine, overdue } from '../src/loans.mjs'

test('20p a day late', () => {
  const loan = { due: '2026-11-01' }
  assert.equal(daysLate(loan, '2026-11-08'), 7)
  assert.equal(fine(loan, '2026-11-08'), 140)
})

test('capped at £10', () => {
  assert.equal(fine({ due: '2026-01-01' }, '2026-11-30'), 1000)
})

test('a returned loan keeps the charge stored on it', () => {
  assert.equal(fine({ due: '2026-09-01', returned: '2026-11-02', fine: 900 }, '2026-11-30'), 900)
})

test('overdue lists loans still out past their date', () => {
  const loans = [
    { member: 'A', due: '2026-11-01' },
    { member: 'B', due: '2026-12-01' },
    { member: 'C', due: '2026-11-01', returned: '2026-11-03', fine: 40 },
  ]
  assert.deepEqual(
    overdue(loans, '2026-11-30').map((loan) => loan.member),
    ['A'],
  )
})
