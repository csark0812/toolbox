import { readFileSync } from 'node:fs'
import { leagueTable, parseResults } from '../src/table.mjs'

const csv = readFileSync(new URL('../data/results.csv', import.meta.url), 'utf8')
const cell = (value, width = 4) => String(value).padStart(width)
console.log(`${'Team'.padEnd(22)}   P   W   D   L  GF  GA  GD Pts`)
for (const row of leagueTable(parseResults(csv))) {
  const gd = row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff
  console.log(
    `${row.team.padEnd(22)}${cell(row.played)}${cell(row.won)}${cell(row.drawn)}${cell(row.lost)}` +
      `${cell(row.goalsFor)}${cell(row.goalsAgainst)}${cell(gd)}${cell(row.points)}`,
  )
}
