import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shareOut } from '../src/shares.mjs'

test('shares are rounded down and the pennies carried over', () => {
  const [shares, leftover] = shareOut(1000, [
    { name: 'A', weight: 2 },
    { name: 'B', weight: 1 },
  ])
  assert.deepEqual(shares, [
    { charity: 'A', pence: 666 },
    { charity: 'B', pence: 333 },
  ])
  assert.equal(leftover, 1)
})

test('an even split leaves nothing over', () => {
  const result = shareOut(900, [
    { name: 'A', weight: 1 },
    { name: 'B', weight: 2 },
  ])
  assert.equal(result[1], 0)
})
