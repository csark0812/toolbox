// Finds who has won each prize. See README.md for the rules.
export const PRIZES = [
  ['oneLine', 1],
  ['twoLines', 2],
  ['fullHouse', 3],
]

/** How many of the ticket's rows are complete once `called` have been called. */
export function rowsComplete(ticket, called) {
  return ticket.rows.filter((row) => row.every((number) => called.includes(number))).length
}

/** For each prize, `{ call, number, tickets }` or null. */
export function winners(tickets, calls) {
  const result = { oneLine: null, twoLines: null, fullHouse: null }
  for (let i = 0; i < calls.length; i++) {
    const called = calls.slice(0, i + 1)
    for (const [prize, rows] of PRIZES) {
      if (result[prize]) continue
      const won = tickets.filter((ticket) => rowsComplete(ticket, called) >= rows)
      if (won.length > 0) {
        result[prize] = { call: i + 1, number: calls[i], tickets: won.map((ticket) => ticket.id) }
      }
    }
    if (result.fullHouse) break
  }
  return result
}
