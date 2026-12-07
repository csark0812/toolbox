// Members, and what a session costs them.
import { CONCESSION_DISCOUNT, MEMBER_DISCOUNT, RATES } from './fees.mjs'

/** Whether someone's subscription covers `date`. */
export function isMember(person, date) {
  return person.paidUntil != null && person.paidUntil >= date
}

/** What `person` pays for one session of the given kind on `date`, in pence. */
export function sessionFee(person, session, date) {
  let fee = RATES[session]
  if (isMember(person, date)) fee -= MEMBER_DISCOUNT
  if (person.concession) fee -= CONCESSION_DISCOUNT
  return fee
}

/** The drop-in price on the posters: a non-member's evening session. */
export const DROP_IN = sessionFee({ paidUntil: null, concession: false }, 'evening', '2026-01-01')

/** 1 for a booking by a member, 0 otherwise: summed for the member count report. */
export const memberBooking = (person, session, date) => (isMember(person, date) ? 1 : 0)

/** One person's bookings and what each cost. */
export function memberSummary(person, bookings) {
  return bookings
    .filter((booking) => booking.name === person.name)
    .map((booking) => ({ ...booking, pence: sessionFee(person, booking.session, booking.date) }))
}
