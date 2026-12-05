import { readFileSync } from 'node:fs'
import { leagueTable } from '../src/league.mjs'

const results = JSON.parse(readFileSync(new URL('../data/results.json', import.meta.url), 'utf8'))

console.log('Pos  Team       P  W  D  L   F   A  Pts')
leagueTable(results).forEach((row, i) => {
  const cells = [row.played, row.won, row.drawn, row.lost].map((n) => String(n).padStart(2))
  const legs = [row.legsFor, row.legsAgainst].map((n) => String(n).padStart(3))
  console.log(
    `${String(i + 1).padStart(3)}  ${row.team.padEnd(9)} ${cells.join(' ')} ${legs.join(' ')}  ${String(row.points).padStart(3)}`,
  )
})
