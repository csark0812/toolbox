import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byDay } from '../src/rounds.mjs'

test('customers are grouped by day in the order of the week', () => {
  const groups = byDay([
    { id: 'C-1', name: 'Ann', day: 'Friday' },
    { id: 'C-2', name: 'Ben', day: 'Tuesday' },
    { id: 'C-3', name: 'Cat', day: 'Friday' },
  ])
  assert.deepEqual(
    groups.map((group) => [group.day, group.customers.length]),
    [
      ['Tuesday', 1],
      ['Friday', 2],
    ],
  )
})
