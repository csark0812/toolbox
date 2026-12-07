import { readFileSync } from 'node:fs'
import { letter } from '../src/letters.mjs'
import * as loans from '../src/loans.mjs'

const [report, today] = process.argv.slice(2)
const all = JSON.parse(readFileSync(new URL('../data/loans.json', import.meta.url), 'utf8'))

if (report === 'overdue') {
  for (const loan of loans.overdue(all, today)) {
    console.log(
      `${loan.member.padEnd(14)}${loan.instrument.padEnd(13)}due ${loan.due}, ${loans.daysLate(loan, today)} days late`,
    )
  }
} else if (report === 'letters') {
  console.log(
    loans
      .overdue(all, today)
      .map((loan) => letter(loan, today))
      .join('\n---\n'),
  )
} else {
  // `fines` lists the per-member total of each loan's figure (the report name minus its "s").
  const perLoan = loans[report.slice(0, -1)]
  const owed = new Map()
  for (const loan of all) owed.set(loan.member, (owed.get(loan.member) ?? 0) + perLoan(loan, today))
  for (const [member, pence] of [...owed].sort(([a], [b]) => a.localeCompare(b))) {
    if (pence > 0) console.log(`${member.padEnd(14)}${loans.pounds(pence).padStart(8)}`)
  }
}
