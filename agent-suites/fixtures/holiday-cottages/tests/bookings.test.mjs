import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canBook, loadFarm, nights } from '../src/bookings.mjs'

const { bookings } = loadFarm()
const stay = (cottage, arrive, depart) => ({ id: 'new', cottage, arrive, depart, guests: 2 })

test('a week is seven nights', () => {
  assert.equal(nights(stay('ty-gwyn', '2026-08-08', '2026-08-15')), 7)
})

test('a booking can start on the day the last guests leave', () => {
  assert.equal(canBook(stay('ysgubor', '2026-08-14', '2026-08-17'), bookings), true)
})

test('a booking that shares a night with another is refused', () => {
  assert.equal(canBook(stay('ysgubor', '2026-08-13', '2026-08-15'), bookings), false)
})
