import { readFileSync } from 'node:fs'
import { isEarly, parseBookings, pitchFee } from '../src/fees.mjs'

const csv = readFileSync(new URL('../data/bookings.csv', import.meta.url), 'utf8')
const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
let total = 0
console.log('Car boot sale, Sunday 17 May 2026')
for (const booking of parseBookings(csv)) {
  const fee = pitchFee(booking)
  total += fee
  const pitch = `${booking.vehicle}${booking.trailer ? ' + trailer' : ''}`
  const notes = [isEarly(booking) ? 'early' : '', booking.charity ? 'charity' : '']
    .filter(Boolean)
    .join(', ')
  console.log(
    `${booking.name.padEnd(22)}${pitch.padEnd(16)}${notes.padEnd(16)}${pounds(fee).padStart(7)}`,
  )
}
console.log(`${parseBookings(csv).length} pitches, ${pounds(total)}`)
