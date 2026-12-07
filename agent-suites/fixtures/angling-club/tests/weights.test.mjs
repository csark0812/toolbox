import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatOunces, ounces } from '../src/weights.mjs'
import { league, placings } from '../src/matches.mjs'

test('weights read as pounds and ounces', () => {
  assert.equal(ounces('12-04'), 196)
  assert.equal(ounces('8-2'), 130)
  assert.equal(ounces('0-14'), 14)
  assert.equal(ounces('DNW'), null)
  assert.throws(() => ounces('3-16'), RangeError)
})

test('weights print as pounds and ounces', () => {
  assert.equal(formatOunces(196), '12lb 04oz')
  assert.equal(formatOunces(null), 'DNW')
})

const match = {
  pegs: [
    { peg: 1, angler: 'A', weight: '3-11' },
    { peg: 2, angler: 'B', weight: 'DNW' },
    { peg: 3, angler: 'C', weight: '5-00' },
    { peg: 4, angler: 'D', weight: '3-11' },
  ],
}

test('equal weights share a place and DNW scores nothing', () => {
  assert.deepEqual(
    placings(match).map((row) => [row.angler, row.place, row.points]),
    [
      ['C', 1, 3],
      ['A', 2, 2],
      ['D', 2, 2],
      ['B', null, 0],
    ],
  )
})

test('the league adds points, then weight', () => {
  assert.deepEqual(
    league([match]).map((row) => [row.angler, row.points, row.oz]),
    [
      ['C', 3, 80],
      ['A', 2, 59],
      ['D', 2, 59],
      ['B', 0, 0],
    ],
  )
})
