import { readFileSync } from 'node:fs'
import { statement } from '../src/statement.mjs'

const payments = JSON.parse(readFileSync(new URL('../data/payments.json', import.meta.url), 'utf8'))
const pounds = (pence) => `£${(pence / 100).toFixed(2)}`.padStart(9)
console.log(
  `${'Member'.padEnd(14)} ${'Week 12'.padStart(9)} ${'Week 24'.padStart(9)} ${'Payout'.padStart(9)} ${'Interest'.padStart(9)}`,
)
for (const row of statement(payments)) {
  const [w12, w24, end] = [row.balances[11], row.balances[23], row.balances.at(-1)]
  console.log(
    `${row.member.padEnd(14)} ${pounds(w12)} ${pounds(w24)} ${pounds(end)} ${pounds(row.interest)}`,
  )
}
