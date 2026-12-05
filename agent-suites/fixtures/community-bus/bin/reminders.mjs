import { readFileSync } from 'node:fs'
import { reminderText } from '../src/sms.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const service = read('service.json')

for (const booking of read('bookings.json'))
  console.log(`To ${booking.mobile}: ${reminderText(booking, service)}`)
