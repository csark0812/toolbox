const DAY = 24 * 60 * 60 * 1000
const toTime = (date) => Date.parse(`${date}T00:00:00Z`)

export const FINE_PER_DAY_PENCE = 50
export const FINE_CAP_PENCE = 500

// The date a loan is due back: the day it went out plus the category's loan period.
export function dueDate(out, loanDays) {
  return new Date(toTime(out) + loanDays * DAY).toISOString().slice(0, 10)
}

// Whole days late when a tool comes back (or is still out) on `day`.
export function daysLate(due, day) {
  if (day < due) return 0
  return Math.round((toTime(day) - toTime(due)) / DAY) + 1
}

export const finePence = (due, day) =>
  Math.min(daysLate(due, day) * FINE_PER_DAY_PENCE, FINE_CAP_PENCE)

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`

// Everything the commands need, looked up by id.
export function shed({ tools, categories, members, loans }) {
  const tool = new Map(tools.map((entry) => [entry.id, entry]))
  const category = new Map(categories.map((entry) => [entry.id, entry]))
  const member = new Map(members.map((entry) => [entry.id, entry]))
  const due = (loan) => dueDate(loan.out, category.get(tool.get(loan.tool).category).loanDays)
  return { tool, category, member, loans, due }
}
