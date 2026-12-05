import assert from 'node:assert/strict'
import { test } from 'node:test'
import { charged, deliveryTotal, orderTotal } from '../src/orders.mjs'
import { weekTotals } from '../src/summary.mjs'

const prices = { oats: 245, refill: 33 }

test('each line is rounded to the penny', () => {
  const order = { lines: [{ item: 'refill', qty: 7.5 }] }
  assert.equal(orderTotal(order, prices), 248)
})

test('delivery is free on goods of £30 or more', () => {
  assert.equal(deliveryTotal({ delivery: true, lines: [{ item: 'oats', qty: 2 }] }, prices), 250)
  assert.equal(deliveryTotal({ delivery: true, lines: [{ item: 'oats', qty: 13 }] }, prices), 0)
  assert.equal(deliveryTotal({ delivery: false, lines: [{ item: 'oats', qty: 1 }] }, prices), 0)
})

test('a closed order is charged at its stored figure', () => {
  const order = { delivery: true, lines: [{ item: 'oats', qty: 2 }], orderTotal: 460 }
  assert.equal(charged(order, prices), 710)
})

test('week totals', () => {
  const week = [
    { delivery: true, lines: [{ item: 'oats', qty: 2 }] },
    { delivery: false, lines: [{ item: 'refill', qty: 10 }] },
  ]
  assert.deepEqual(weekTotals(week, prices), { order: 820, delivery: 250 })
})
