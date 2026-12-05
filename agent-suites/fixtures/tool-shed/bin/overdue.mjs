import { load } from '../src/data.mjs'
import { daysLate, finePence, pounds, shed } from '../src/loans.mjs'

const day = process.argv[2] ?? new Date().toISOString().slice(0, 10)
const { tool, member, loans, due } = shed(load())

const overdue = loans.filter((loan) => !loan.back && daysLate(due(loan), day) > 0)
if (!overdue.length) console.log(`Nothing overdue on ${day}.`)
for (const loan of overdue) {
  const who = member.get(loan.member)
  console.log(
    `${loan.id}  ${tool.get(loan.tool).name}  ${who.name} (${who.phone})  due ${due(loan)}, ${daysLate(due(loan), day)} days overdue, fine so far ${pounds(finePence(due(loan), day))}`,
  )
}
