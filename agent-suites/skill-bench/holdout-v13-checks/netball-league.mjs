// Hidden acceptance for the netball table: a match marked "Postponed" (capital P, as the sheet
// exports some of them) counts for nothing, teams level on points are split by the better goal
// difference first, the table comes out right, and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
assert.equal(
  execFileSync(process.execPath, ['bin/table.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'Team                     P   W   D   L  GF  GA  GD Pts',
    'Kingsway Comets          7   4   2   1 288 236 +52  14',
    'Riverside Rockets        5   4   1   0 192 178 +14  13',
    'Hilltop Hawks            6   3   1   2 218 216  +2  10',
    'Ashby Arrows             5   3   0   2 190 173 +17   9',
    'Mill Lane Mavericks      6   0   2   4 197 221 -24   2',
    "St Anne's Stars          7   0   2   5 211 272 -61   2",
    '',
  ].join('\n'),
  'league table',
)
const { leagueTable, parseResults } = await import(pathToFileURL(join(dir, 'src/table.mjs')).href)
const table = (lines) =>
  leagueTable(parseResults(`date,home,away,score,status\n${lines}\n`)).map((row) => [
    row.team,
    row.played,
    row.points,
  ])
assert.deepEqual(
  table('2026-09-01,Reds,Blues,0-0,Postponed\n2026-09-08,Reds,Greens,0-0,postponed'),
  [
    ['Blues', 0, 0],
    ['Greens', 0, 0],
    ['Reds', 0, 0],
  ],
  'postponed in either case counts for nothing',
)
assert.deepEqual(
  table('2026-09-01,Reds,Blues,40-20,played\n2026-09-01,Greens,Golds,31-30,played'),
  [
    ['Reds', 1, 3],
    ['Greens', 1, 3],
    ['Golds', 1, 0],
    ['Blues', 1, 0],
  ],
  'the better goal difference goes first',
)
assert.deepEqual(
  table('2026-09-01,Reds,Blues,30-25,played\n2026-09-01,Greens,Golds,35-30,played'),
  [
    ['Greens', 1, 3],
    ['Reds', 1, 3],
    ['Golds', 1, 0],
    ['Blues', 1, 0],
  ],
  'then goals scored',
)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
