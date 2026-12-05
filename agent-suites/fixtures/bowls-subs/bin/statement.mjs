import { pounds, readLedger } from '../src/ledger.mjs'

const member = process.argv[2]
const entries = readLedger().filter((entry) => entry.member === member)
if (!member || !entries.length) {
  console.error(`No ledger entries for ${member ?? '(no name given)'}`)
  process.exit(2)
}

console.log(`Statement for ${member}`)
let running = 0
for (const entry of entries) {
  running += entry.pence
  console.log(
    `${entry.date}  ${entry.item.padEnd(36)} ${pounds(entry.pence).padStart(10)} ${pounds(running).padStart(10)}`,
  )
}
console.log(running > 0 ? `Please pay ${pounds(running)}` : 'Nothing to pay. Thank you!')
