import { readFileSync } from 'node:fs'
import { byDay } from '../src/rounds.mjs'

const customers = JSON.parse(
  readFileSync(new URL('../data/customers.json', import.meta.url), 'utf8'),
)

for (const { day, customers: list } of byDay(customers)) {
  console.log(`${day} (${list.length})`)
  for (const customer of list) console.log(`  ${customer.id}  ${customer.name}`)
}
