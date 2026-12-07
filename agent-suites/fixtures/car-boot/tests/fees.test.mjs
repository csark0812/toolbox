import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBookings, pitchFee } from '../src/fees.mjs'

const booking = (fields) => ({
  vehicle: 'car',
  trailer: false,
  booked: '15/05/2026',
  charity: false,
  ...fields,
})

test('a car is £10 and a van £14', () => {
  assert.equal(pitchFee(booking({})), 1000)
  assert.equal(pitchFee(booking({ vehicle: 'van' })), 1400)
})

test('a trailer adds £4', () => {
  assert.equal(pitchFee(booking({ trailer: true })), 1400)
})

test('booking well ahead takes £3 off', () => {
  assert.equal(pitchFee(booking({ booked: '01/03/2026' })), 700)
})

test('charity stalls pay half', () => {
  assert.equal(pitchFee(booking({ charity: true })), 500)
})

test('the sheet is read with yes and no columns', () => {
  const [row] = parseBookings(
    'name,vehicle,trailer,booked,charity,paid\nA,van,yes,01/05/2026,no,cash\n',
  )
  assert.deepEqual(row, {
    name: 'A',
    vehicle: 'van',
    trailer: true,
    booked: '01/05/2026',
    charity: false,
    paid: 'cash',
  })
})
