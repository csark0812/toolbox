// Weekly balances for the Christmas savings club. See README.md for the rules.
export const START = '2026-01-05'
export const WEEKS = 48
export const WEEKLY_RATE = 0.0008
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** The club week a payment falls in; a payment before the start counts in week 0. */
export function weekOf(date) {
  const ms = Date.parse(`${date}T00:00:00Z`) - Date.parse(`${START}T00:00:00Z`)
  return Math.max(0, Math.floor(ms / WEEK_MS))
}

/** A member's balance and the interest paid to them by the end of `week`. */
export function balanceAfter(payments, member, week) {
  let balance = 0
  let interest = 0
  for (let w = 0; w <= week; w++) {
    for (const payment of payments) {
      if (payment.member === member && weekOf(payment.date) === w) balance += payment.pence
    }
    if (balance > 0) {
      const added = Math.round(balance * WEEKLY_RATE)
      balance += added
      interest += added
    }
  }
  return { balance, interest }
}

/** One row per member, by name: the balance at the end of every week and the interest paid. */
export function statement(payments, weeks = WEEKS) {
  const members = [...new Set(payments.map((payment) => payment.member))]
  members.sort((a, b) => a.localeCompare(b))
  return members.map((member) => {
    const balances = []
    for (let week = 0; week < weeks; week++) {
      balances.push(balanceAfter(payments, member, week).balance)
    }
    return { member, balances, interest: balanceAfter(payments, member, weeks - 1).interest }
  })
}
