import { load } from '../src/data.mjs'
import { daysLate, finePence, pounds, shed } from '../src/loans.mjs'

const { tool, member, loans, due } = shed(load())

let total = 0
for (const loan of loans.filter((entry) => entry.back)) {
  const fine = finePence(due(loan), loan.back)
  if (!fine) continue
  total += fine
  const late = daysLate(due(loan), loan.back)
  console.log(
    `${loan.id}  ${member.get(loan.member).name.padEnd(13)} ${tool.get(loan.tool).name.padEnd(22)} ${String(late).padStart(2)} days late  ${pounds(fine)}`,
  )
}
console.log(`Total fines  ${pounds(total)}`)
