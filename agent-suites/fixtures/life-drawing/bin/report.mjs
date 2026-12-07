import { readFileSync } from 'node:fs'
import { pounds } from '../src/fees.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const people = new Map(read('people.json').map((person) => [person.name, person]))
const bookings = read('bookings.json')
for (const report of JSON.parse(
  readFileSync(new URL('../config/reports.json', import.meta.url), 'utf8'),
)) {
  const module = await import(`../src/${report.module}.mjs`)
  const figure = bookings.reduce(
    (sum, booking) =>
      sum + module[report.fn](people.get(booking.name), booking.session, booking.date),
    0,
  )
  console.log(`${report.title.padEnd(18)}${report.money ? pounds(figure) : figure}`)
}
