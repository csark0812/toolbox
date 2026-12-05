import { balances, pounds, readLedger } from '../src/ledger.mjs'

let owed = 0
for (const [member, pence] of [...balances(readLedger())].sort(([a], [b]) => a.localeCompare(b))) {
  const label = pence > 0 ? 'owes' : pence < 0 ? 'in credit' : 'settled'
  console.log(`${member.padEnd(15)} ${pounds(pence).padStart(9)}  ${label}`)
  if (pence > 0) owed += pence
}
console.log(`Outstanding     ${pounds(owed).padStart(9)}`)
