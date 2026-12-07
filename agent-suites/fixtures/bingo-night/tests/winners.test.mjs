import assert from 'node:assert/strict'
import { test } from 'node:test'
import { winners } from '../src/winners.mjs'

const ticket = (id, rows) => ({ id, rows })
const a = ticket('A', [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
])
const b = ticket('B', [
  [1, 2, 3, 4, 5],
  [16, 17, 18, 19, 20],
  [21, 22, 23, 24, 25],
])

test('a shared line goes to every ticket that gets there on the same call', () => {
  const result = winners([a, b], [5, 4, 3, 2, 1])
  assert.deepEqual(result.oneLine, { call: 5, number: 1, tickets: ['A', 'B'] })
  assert.equal(result.twoLines, null)
  assert.equal(result.fullHouse, null)
})

test('two lines and a full house', () => {
  const calls = Array.from({ length: 15 }, (_, i) => i + 1)
  const result = winners([b, a], calls)
  assert.deepEqual(result.oneLine, { call: 5, number: 5, tickets: ['B', 'A'] })
  assert.deepEqual(result.twoLines, { call: 10, number: 10, tickets: ['A'] })
  assert.deepEqual(result.fullHouse, { call: 15, number: 15, tickets: ['A'] })
})
