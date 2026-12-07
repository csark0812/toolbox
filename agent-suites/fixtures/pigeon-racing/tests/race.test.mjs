import assert from 'node:assert/strict'
import { test } from 'node:test'
import { distanceYards, flyingMinutes, raceResult } from '../src/race.mjs'

test('distances are turned into yards', () => {
  assert.equal(distanceYards('100.0000'), 176000)
  assert.equal(distanceYards('3.0000'), 5280)
})

test('a clock that gained has the gain taken off', () => {
  assert.equal(flyingMinutes('2026-07-11T07:00:00', '09:00:10', 10), 120)
  assert.equal(flyingMinutes('2026-07-11T07:00:00', '09:00:00', -60), 121)
})

test('the fastest bird wins the first prize', () => {
  const race = {
    liberated: '2026-07-11T07:00:00',
    prizesPence: [500],
    clockVariationSeconds: {},
    birds: [
      { ring: 'A', member: 'X', clocked: '09:00:00' },
      { ring: 'B', member: 'Y', clocked: '08:50:00' },
    ],
  }
  const lofts = [
    { member: 'X', distance: '100.0000' },
    { member: 'Y', distance: '100.0000' },
  ]
  const result = raceResult(race, lofts)
  assert.deepEqual(
    result.map((row) => [row.ring, row.prizePence]),
    [
      ['B', 500],
      ['A', 0],
    ],
  )
})
