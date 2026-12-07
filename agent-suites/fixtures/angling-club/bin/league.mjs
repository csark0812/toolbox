import { MATCHES, league, matchIds, readMatch } from '../src/matches.mjs'
import { formatOunces } from '../src/weights.mjs'

const table = league(matchIds().map((id) => readMatch(MATCHES, id)))
console.log(`Winter league after ${matchIds().length} matches`)
table.forEach((row, i) =>
  console.log(
    `${String(i + 1).padStart(2)}  ${row.angler.padEnd(16)} ${String(row.points).padStart(3)} pts  ${formatOunces(row.oz).padStart(9)}  (${row.matches} fished)`,
  ),
)
