import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parsePledge, walkerTotals } from '../src/totals.mjs'

test('fixed and per-mile pledges in pounds', () => {
  assert.deepEqual(parsePledge('£10'), { perMile: false, pence: 1000 })
  assert.deepEqual(parsePledge('£2.50'), { perMile: false, pence: 250 })
  assert.deepEqual(parsePledge('£1/mile'), { perMile: true, pence: 100 })
})

test('per-mile pledges use the miles walked, and Gift Aid adds 25%', () => {
  const [row] = walkerTotals(
    [{ walker: 'Ann', miles: 6 }],
    [
      { walker: 'Ann', pledge: '£1/mile', giftAid: 'yes' },
      { walker: 'Ann', pledge: '£5', giftAid: 'no' },
    ],
  )
  assert.equal(row.raised, 1100)
  assert.equal(row.giftAid, 150)
  assert.equal(row.total, '£12.50')
})
