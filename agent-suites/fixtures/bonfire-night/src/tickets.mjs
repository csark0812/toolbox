// Ticket prices for the Round Table bonfire and fireworks on the rec. Amounts are in pence.
export const ADULT = 800
export const CHILD = 400
export const ADVANCE_OFF = 100
export const PARKING = 500
export const CONCESSION = 0.25

/**
 * The price of one ticket. Under-5s are free and children (5 to 15) pay the child price. Adults
 * with a concession get 25% off. Booking in advance takes £1 off a paid ticket. Parking is extra.
 */
export function ticketPrice(age, advance, parking, concession) {
  let pence = age < 5 ? 0 : age < 16 ? CHILD : ADULT
  if (concession && age >= 16) pence = Math.round(pence * (1 - CONCESSION))
  if (advance && pence > 0) pence -= ADVANCE_OFF
  if (parking) pence += PARKING
  return pence
}
