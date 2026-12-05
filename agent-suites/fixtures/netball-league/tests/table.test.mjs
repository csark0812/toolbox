import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leagueTable, parseResults } from '../src/table.mjs'

const table = (lines) => leagueTable(parseResults(`date,home,away,score,status\n${lines}\n`))

test('a win is three points and a draw one', () => {
  const rows = table('2026-09-01,Reds,Blues,30-28,played\n2026-09-08,Blues,Greens,25-25,played')
  assert.deepEqual(Object.fromEntries(rows.map((row) => [row.team, row.points])), {
    Reds: 3,
    Blues: 1,
    Greens: 1,
  })
  assert.equal(rows[0].team, 'Reds')
})

test('a postponed match does not count', () => {
  const rows = table('2026-09-01,Reds,Blues,0-0,postponed')
  assert.deepEqual(
    rows.map((row) => [row.team, row.played, row.points]),
    [
      ['Blues', 0, 0],
      ['Reds', 0, 0],
    ],
  )
})
