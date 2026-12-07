import { hireCharge, loadBookings } from '../src/charges.mjs'
import { pounds } from '../src/money.mjs'

for (const booking of loadBookings())
  console.log(
    `${booking.id} ${booking.date} ${booking.start}–${booking.end} ${booking.event}: ${pounds(hireCharge(booking))}`,
  )
