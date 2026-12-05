import { readFileSync } from 'node:fs'
import { familyBills, parseSignups } from '../src/bills.mjs'

const read = (file) => readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8')
const bills = familyBills(parseSignups(read('signups.csv')), JSON.parse(read('deposits.json')))
const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
let total = 0
for (const bill of bills.sort((a, b) => a.family.localeCompare(b.family))) {
  total += bill.pence
  const girls = bill.girls.join(', ')
  console.log(`${bill.family.padEnd(10)} ${girls.padEnd(22)} ${pounds(bill.pence).padStart(8)}`)
}
console.log(`${'Total'.padEnd(33)} ${pounds(total).padStart(8)}`)
