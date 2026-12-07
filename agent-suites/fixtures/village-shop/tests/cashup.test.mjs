import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cashUp, expectedCash, parseTill, pence } from '../src/cashup.mjs'

test('till amounts are read in pence', () => {
  assert.equal(pence('3.20'), 320)
  assert.equal(pence('9.99'), 999)
  assert.equal(pence('0.85'), 85)
})

test('cash sales go in the drawer and card sales do not', () => {
  const rows = [
    { type: 'sale', method: 'cash', amount: '2.60', cashback: '' },
    { type: 'sale', method: 'card', amount: '7.40', cashback: '' },
  ]
  assert.equal(expectedCash(rows, 5000), 5260)
})

test('cashback comes out of the drawer', () => {
  const rows = [{ type: 'sale', method: 'card', amount: '18.40', cashback: '10.00' }]
  assert.equal(expectedCash(rows, 5000), 4000)
})

test('a day is compared with what was counted', () => {
  const rows = parseTill(
    'time,type,method,amount,cashback,note\n2026-12-01T09:00,sale,cash,1.20,,\n2026-12-02T09:00,sale,cash,5.00,,',
  )
  assert.deepEqual(cashUp(rows, [{ date: '2026-12-01', float: '50.00', counted: '51.00' }]), [
    { date: '2026-12-01', expected: 5120, counted: 5100, difference: -20 },
  ])
})
