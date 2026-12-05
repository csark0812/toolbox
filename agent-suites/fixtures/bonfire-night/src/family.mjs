// Family bookings: one car per family, so parking is charged on the first ticket only.
import { ticketPrice } from './tickets.mjs'

export function familyPrice(ages, { advance = false, parking = false } = {}) {
  return ages.reduce((sum, age, i) => sum + ticketPrice(age, advance, parking && i === 0, false), 0)
}
