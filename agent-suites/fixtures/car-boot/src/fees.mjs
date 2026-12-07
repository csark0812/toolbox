// Pitch fees for the car boot sale. See README.md for the rules.
export const SALE_DAY = Date.UTC(2026, 4, 17)
export const CAR = 1000
export const VAN = 1400
export const TRAILER = 400
export const EARLY_BIRD = 300
export const EARLY_DAYS = 14
const DAY_MS = 24 * 60 * 60 * 1000

/** A day/month/year date from the bookings sheet, as a UTC timestamp. */
export function parseDate(text) {
  const [day, month, year] = text.split('/').map(Number)
  return Date.UTC(year, month, day)
}

/** Whole days between the booking and the sale. */
export function daysAhead(booked) {
  return Math.round((SALE_DAY - parseDate(booked)) / DAY_MS)
}

export const isEarly = (booking) => daysAhead(booking.booked) >= EARLY_DAYS

/** The fee for one pitch, in pence. */
export function pitchFee(booking) {
  let fee = booking.vehicle === 'van' ? VAN : CAR
  if (booking.trailer) fee += TRAILER
  if (booking.charity) fee = fee / 2
  if (isEarly(booking)) fee -= EARLY_BIRD
  return fee
}

/** Bookings from the exported sheet. */
export function parseBookings(csv) {
  const [, ...rows] = csv.trim().split('\n')
  return rows.map((row) => {
    const [name, vehicle, trailer, booked, charity, paid] = row.split(',')
    return {
      name,
      vehicle,
      trailer: trailer === 'yes',
      booked,
      charity: charity === 'yes',
      paid,
    }
  })
}
