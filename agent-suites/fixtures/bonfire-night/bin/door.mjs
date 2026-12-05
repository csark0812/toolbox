// Takings from the card machines on the gate, from the export in data/door-sales.csv.
import { readFileSync } from 'node:fs'
import { ticketPrice } from '../src/tickets.mjs'

const csv = readFileSync(new URL('../data/door-sales.csv', import.meta.url), 'utf8')
const [, ...rows] = csv.trim().split('\n')
let tickets = 0
let pence = 0
for (const row of rows) {
  // Columns are age, adv, park, conc, in the order ticketPrice takes them.
  const fields = row.split(',').map(Number)
  pence += ticketPrice(...fields)
  tickets++
}
console.log(`${tickets} tickets on the gate, £${(pence / 100).toFixed(2)}`)
