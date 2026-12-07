import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clashes } from '../src/clashes.mjs'

const booking = (id, room, start, end, extra = {}) => ({
  id,
  room,
  date: '2026-10-03',
  start,
  end,
  status: 'confirmed',
  ...extra,
})

test('overlapping bookings for the same room clash', () => {
  assert.deepEqual(
    clashes([booking('a', 'hall', '10:00', '12:00'), booking('b', 'hall', '11:00', '13:00')]),
    [['a', 'b']],
  )
})

test('back to back is fine, and other rooms are fine', () => {
  assert.deepEqual(
    clashes([
      booking('a', 'hall', '10:00', '12:00'),
      booking('b', 'hall', '12:00', '13:00'),
      booking('c', 'den', '10:00', '12:00'),
    ]),
    [],
  )
})

test('the whole hut clashes with every room; cancelled bookings never clash', () => {
  assert.deepEqual(
    clashes([
      booking('a', 'den', '10:00', '12:00'),
      booking('b', 'whole hut', '11:00', '13:00'),
      booking('c', 'kitchen', '11:00', '12:00', { status: 'cancelled' }),
      booking('d', 'kitchen', '12:30', '14:00'),
    ]),
    [
      ['a', 'b'],
      ['b', 'd'],
    ],
  )
})

test('different days never clash', () => {
  assert.deepEqual(
    clashes([
      booking('a', 'hall', '10:00', '12:00'),
      booking('b', 'hall', '10:00', '12:00', { date: '2026-10-04' }),
    ]),
    [],
  )
})
