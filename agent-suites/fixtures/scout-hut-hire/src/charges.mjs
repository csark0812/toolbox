import { readFileSync } from 'node:fs'

export const HOUR_PENCE = 1800
export const LATE_FEE_PENCE = 1500
/** Bookings that run past this time pay the late fee. */
export const LATE_FROM = '22:00'

export function loadBookings(path = new URL('../data/bookings.json', import.meta.url)) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function minutes(time) {
  const [hours, mins] = time.split(':')
  return Number(hours) * 60 + Number(mins)
}

/** What a booking pays: the hire by the minute, and the late fee if it runs past 22:00. */
export function hireCharge(booking) {
  const length = minutes(booking.end) - minutes(booking.start)
  let charge = (length * HOUR_PENCE) / 60
  if (minutes(booking.end) > minutes(LATE_FROM)) {
    charge = charge + LATE_FEE_PENCE
  }
  return charge
}
