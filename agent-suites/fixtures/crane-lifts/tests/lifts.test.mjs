import assert from 'node:assert/strict'
import { test } from 'node:test'
import { liftCharge, liftLine } from '../src/lifts.mjs'

test('a lift is £14.00 a metre', () => {
  assert.equal(liftCharge({ lengthMetres: 10.0 }), 14000)
})

test('the length counts to the tenth of a metre', () => {
  assert.equal(liftCharge({ lengthMetres: 5.6 }), 7840)
})

test('the sheet shows the boat, its length and the day', () => {
  assert.equal(
    liftLine({ boat: 'Curlew', lengthMetres: 7, date: '2026-10-14' }),
    'Curlew 7.0 m on 2026-10-14: lift £98.00',
  )
})
