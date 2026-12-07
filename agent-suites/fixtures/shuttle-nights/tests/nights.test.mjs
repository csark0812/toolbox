import assert from 'node:assert/strict'
import { test } from 'node:test'
import { book, NIGHT_PENCE, PLACES } from '../src/nights.mjs'

const store = (booked = [], waiting = []) => ({
  members: [
    { id: 'a', credit: 900 },
    { id: 'b', credit: 100 },
  ],
  nights: [{ id: 'n', date: '2026-12-01', booked, waiting, cancelled: false }],
})

test('booking a place takes £4.50 off the credit', () => {
  const s = store()
  assert.equal(book(s, 'n', 'a').status, 201)
  assert.equal(s.members[0].credit, 900 - NIGHT_PENCE)
})

test('a member without enough credit cannot book', () => {
  assert.equal(book(store(), 'n', 'b').status, 402)
})

test('a full night puts you on the waiting list without charging you', () => {
  const s = store(Array.from({ length: PLACES }, (_, i) => `x${i}`))
  assert.equal(book(s, 'n', 'a').status, 202)
  assert.deepEqual(s.nights[0].waiting, ['a'])
  assert.equal(s.members[0].credit, 900)
})
