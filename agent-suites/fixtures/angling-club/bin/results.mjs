import { MATCHES, matchIds, placings, readMatch } from '../src/matches.mjs'
import { formatOunces } from '../src/weights.mjs'

const id = process.argv[2]
if (!matchIds().includes(id)) {
  console.error(`Usage: npm run results -- <match>, one of:\n${matchIds().join('\n')}`)
  process.exit(2)
}
const match = readMatch(MATCHES, id)
console.log(`${match.venue}, ${match.date}`)
for (const row of placings(match))
  console.log(
    `${String(row.place ?? '-').padStart(2)}  peg ${String(row.peg).padStart(2)}  ${row.angler.padEnd(16)} ${formatOunces(row.oz).padStart(9)}  ${row.points} pts`,
  )
