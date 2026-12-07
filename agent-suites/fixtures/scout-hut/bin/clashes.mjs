import { readFileSync } from 'node:fs'
import { clashes } from '../src/clashes.mjs'

const bookings = JSON.parse(readFileSync(new URL('../data/bookings.json', import.meta.url), 'utf8'))
const byId = new Map(bookings.map((booking) => [booking.id, booking]))
const describe = (id) => {
  const b = byId.get(id)
  return `${id} ${b.group} (${b.room}, ${b.start}-${b.end})`
}
const found = clashes(bookings)
for (const [first, second] of found) {
  console.log(`${byId.get(first).date}  ${describe(first)} clashes with ${describe(second)}`)
}
console.log(`${found.length} clashes in ${bookings.length} bookings`)
