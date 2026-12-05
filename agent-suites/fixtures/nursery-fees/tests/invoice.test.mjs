import assert from 'node:assert/strict'
import { test } from 'node:test'
import { monthlyInvoice } from '../src/invoice.mjs'

const child = { id: 'ch-9', name: 'A. Child', family: 'fam-9', funded: false }

test('every hour is charged at £6.50, to the minute', () => {
  const sessions = [
    { child: 'ch-9', date: '2026-09-08', start: '08:00', end: '18:00' },
    { child: 'ch-9', date: '2026-09-10', start: '09:15', end: '12:00' },
  ]
  assert.equal(monthlyInvoice(child, '2026-09', sessions), 8288)
})

test("another month's sessions are not on the invoice", () => {
  const sessions = [{ child: 'ch-9', date: '2026-10-06', start: '08:00', end: '18:00' }]
  assert.equal(monthlyInvoice(child, '2026-09', sessions), 0)
})
