import { appendFileSync, readFileSync } from 'node:fs'
import { balances, parseAmount, pounds, readLedger, splitCsvLine } from '../src/ledger.mjs'

// npm run import-bank -- <bank export.csv>
// Adds every `BOWLS SUBS <name>` credit in the bank's export as a payment from that member.
const file = process.argv[2]
if (!file) {
  console.error('Usage: npm run import-bank -- <bank export.csv>')
  process.exit(2)
}
const members = [...balances(readLedger()).keys()]
const [, ...lines] = readFileSync(file, 'utf8').trim().split('\n')
const rows = []
for (const line of lines) {
  const [day, description, amount] = splitCsvLine(line)
  const match = /^BOWLS SUBS (.+)$/i.exec(description.trim())
  if (!match) continue
  const member = members.find((name) => name.toLowerCase() === match[1].trim().toLowerCase())
  if (!member) {
    console.error(`Skipped ${description}: no member called ${match[1]}`)
    continue
  }
  const [dd, mm, yyyy] = day.split('/')
  const pence = Math.abs(parseAmount(amount))
  rows.push(`${yyyy}-${mm}-${dd},${member},Payment (bank),-${(pence / 100).toFixed(2)}\n`)
  console.log(`${member}: ${pounds(pence)}`)
}
// One write at the end, so a bad line part-way through adds nothing.
appendFileSync(new URL('../data/ledger.csv', import.meta.url), rows.join(''))
console.log(`${rows.length} payments imported`)
