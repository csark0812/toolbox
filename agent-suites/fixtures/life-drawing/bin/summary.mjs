import { readFileSync } from 'node:fs'
import { memberSummary } from '../src/members.mjs'
import { pounds } from '../src/fees.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const name = process.argv[2]
const person = read('people.json').find((p) => p.name === name)
for (const row of memberSummary(person, read('bookings.json'))) {
  console.log(`${row.date}  ${row.session.padEnd(10)}${pounds(row.pence).padStart(8)}`)
}
