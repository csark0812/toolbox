import assert from 'node:assert/strict'
import { test } from 'node:test'
import { campFee, familyBills, parseSignups } from '../src/bills.mjs'

test('a blank nights column is the full weekend', () => {
  const [girl] = parseSignups('name,family,nights,bag\nAmy,Shaw,,no\n')
  assert.equal(girl.nights, 2)
  assert.equal(campFee(girl), 7300)
})

test('one girl pays camp and bag hire less the deposit', () => {
  const girls = [{ name: 'Amy', family: 'Shaw', nights: 2, bag: true }]
  assert.deepEqual(familyBills(girls, { Shaw: 2000 }), [
    { family: 'Shaw', girls: ['Amy'], pence: 5700 },
  ])
})

test('a family with no deposit pays in full', () => {
  const girls = [{ name: 'Amy', family: 'Shaw', nights: 1, bag: false }]
  assert.equal(familyBills(girls, {})[0].pence, 3650)
})
