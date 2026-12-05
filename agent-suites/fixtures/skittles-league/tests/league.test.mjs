import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leagueTable } from '../src/league.mjs'

const row = (table, team) => table.find((entry) => entry.team === team)

test('a win is worth two points and a draw one', () => {
  const table = leagueTable([
    { home: 'Anchor', away: 'Bell', homeLegs: 7, awayLegs: 5, status: 'played' },
    { home: 'Crown', away: 'Ship', homeLegs: 6, awayLegs: 6, status: 'played' },
  ])
  assert.equal(row(table, 'Anchor').points, 2)
  assert.equal(row(table, 'Bell').points, 0)
  assert.equal(row(table, 'Crown').points, 1)
  assert.equal(row(table, 'Ship').points, 1)
})

test('an abandoned match does not count', () => {
  const table = leagueTable([
    { home: 'Plough', away: 'Bell', homeLegs: 4, awayLegs: 2, status: 'abandoned' },
    { home: 'Plough', away: 'Bell', homeLegs: 5, awayLegs: 7, status: 'played' },
  ])
  assert.equal(row(table, 'Plough').played, 1)
  assert.equal(row(table, 'Bell').points, 2)
})

test('teams level on points are split by leg difference', () => {
  const table = leagueTable([
    { home: 'Anchor', away: 'Bell', homeLegs: 7, awayLegs: 5, status: 'played' },
    { home: 'Ship', away: 'Crown', homeLegs: 9, awayLegs: 3, status: 'played' },
  ])
  assert.deepEqual(
    table.slice(0, 2).map((entry) => entry.team),
    ['Ship', 'Anchor'],
  )
})
