// Instrument loans: what's late and what it costs. See README.md for the rules.
export const PER_DAY = 20
export const CAP = 1000
const DAY_MS = 24 * 60 * 60 * 1000
const day = (date) => Date.parse(`${date}T00:00:00Z`)

/** Days past the due date, up to `today` or the day it came back. */
export function daysLate(loan, today) {
  const end = loan.returned ?? today
  return Math.max(0, Math.round((day(end) - day(loan.due)) / DAY_MS))
}

/** The late charge on a loan, in pence: the figure stored when it came back, or what it is so far. */
export function fine(loan, today) {
  if (loan.returned && loan.fine !== undefined) return loan.fine
  return Math.min(CAP, daysLate(loan, today) * PER_DAY)
}

/** Loans still out past their due date. */
export const overdue = (loans, today) =>
  loans.filter((loan) => !loan.returned && daysLate(loan, today) > 0)

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
