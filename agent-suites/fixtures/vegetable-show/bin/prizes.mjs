import { readFileSync } from 'node:fs'
import { owed, parseCsv, pounds } from '../src/prizes.mjs'

const read = (name) => parseCsv(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const totals = owed(read('results.csv'), read('classes.csv'))

let total = 0
for (const [name, pence] of [...totals].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`${name.padEnd(20)} ${pounds(pence).padStart(7)}`)
  total += pence
}
console.log(`${'Total'.padEnd(20)} ${pounds(total).padStart(7)}`)
