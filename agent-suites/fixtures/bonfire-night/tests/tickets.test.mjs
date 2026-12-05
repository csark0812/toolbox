import assert from 'node:assert/strict'
import { test } from 'node:test'
import { familyPrice } from '../src/family.mjs'
import { priceFromForm } from '../src/online.mjs'
import { ticketPrice } from '../src/tickets.mjs'

test('gate prices', () => {
  assert.equal(ticketPrice(30, false, false, false), 800)
  assert.equal(ticketPrice(10, false, false, false), 400)
  assert.equal(ticketPrice(4, false, false, false), 0)
  assert.equal(ticketPrice(70, false, false, true), 600)
})

test('advance booking and parking', () => {
  assert.equal(ticketPrice(30, true, true, false), 1200)
  assert.equal(ticketPrice(3, true, false, false), 0)
  assert.equal(ticketPrice(10, false, false, true), 400)
})

test('a family pays for parking once', () => {
  assert.equal(familyPrice([40, 38, 9, 2], { advance: true, parking: true }), 700 + 700 + 300 + 500)
})

test('the online form', () => {
  assert.equal(priceFromForm({ age: '67', parking: 'on', concession: 'on' }), 1000)
  assert.equal(priceFromForm({ age: '12' }), 300)
})
