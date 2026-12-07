import { load } from '../src/data.mjs'
import { pounds, sessionTakings } from '../src/club.mjs'

const { sessions, members, rates } = load()
let total = 0
for (const session of sessions) {
  const row = sessionTakings(session, members, rates)
  total += row.total
  console.log(
    `${row.date}  members ${row.members}  concessions ${row.concessions}  guests ${row.guests}  ${pounds(row.total)}`,
  )
}
console.log(`Total  ${pounds(total)}`)
