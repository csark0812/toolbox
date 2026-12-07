import { readFileSync } from 'node:fs'
import { pounds, readCsv, walkerTotals } from '../src/totals.mjs'

const read = (name) => readCsv(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const walkers = read('walkers.csv').map((row) => ({ ...row, miles: Number(row.miles) }))
const rows = walkerTotals(walkers, read('pledges.csv'))
console.log(
  `${'Walker'.padEnd(14)}${'Miles'.padStart(6)}${'Pledged'.padStart(10)}${'Gift Aid'.padStart(10)}${'Total'.padStart(10)}`,
)
for (const row of rows) {
  console.log(
    `${row.walker.padEnd(14)}${String(row.miles).padStart(6)}${pounds(row.raised).padStart(10)}${pounds(row.giftAid).padStart(10)}${row.total.padStart(10)}`,
  )
}
const all = rows.reduce((sum, row) => sum + row.raised + row.giftAid, 0)
console.log(`Raised altogether: ${pounds(all)}`)
console.log(`Fundraiser shield: ${rows[0].walker}`)
