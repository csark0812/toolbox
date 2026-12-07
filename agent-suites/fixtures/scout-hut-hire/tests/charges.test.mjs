import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hireCharge } from '../src/charges.mjs'
import { pounds } from '../src/money.mjs'

test('the hut is £18.00 an hour', () => {
  assert.equal(hireCharge({ start: '10:00', end: '13:00' }), 5400)
})

test('the hire is charged by the minute', () => {
  assert.equal(hireCharge({ start: '19:00', end: '20:30' }), 2700)
})

test('running past 22:00 adds the late fee', () => {
  assert.equal(hireCharge({ start: '19:00', end: '23:30' }), 9600)
})

test('pounds shows whole pence as pounds and pence', () => {
  assert.equal(pounds(8705), '£87.05')
})
