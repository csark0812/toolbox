import { pounds } from './money.mjs'

export const RATE = 650 // pence an hour

const minutes = (time) => {
  const [hours, mins] = time.split(':').map(Number)
  return hours * 60 + mins
}

export function sessionHours(session) {
  return (minutes(session.end) - minutes(session.start)) / 60
}

export function monthlyInvoice(child, month, sessions) {
  const mine = sessions.filter(
    (session) => session.child === child.id && session.date.startsWith(month),
  )
  const hours = mine.reduce((sum, session) => sum + sessionHours(session), 0)
  return Math.round(hours * RATE)
}

export function invoiceLine(child, month, nursery) {
  return `${child.name}  ${month}  ${pounds(monthlyInvoice(child, month, nursery.sessions))}`
}
