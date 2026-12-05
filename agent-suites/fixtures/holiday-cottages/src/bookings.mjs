import { readFileSync } from 'node:fs'

const DAY = 86400000
const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

export function loadFarm() {
  return { cottages: read('cottages'), bookings: read('bookings'), cleaners: read('cleaners') }
}

export function nights(booking) {
  let count = 0
  for (let day = Date.parse(booking.arrive); day < Date.parse(booking.depart); day += DAY)
    count += 1
  return count
}

// Two stays clash when they share a night. Leaving on the morning another stay arrives is fine.
export function clashes(a, b) {
  return a.cottage === b.cottage && a.arrive < b.depart && b.arrive < a.depart
}

export function canBook(booking, bookings) {
  return !bookings.some((other) => clashes(booking, other))
}
