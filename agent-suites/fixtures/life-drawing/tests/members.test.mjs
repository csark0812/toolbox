import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DROP_IN, isMember, sessionFee } from '../src/members.mjs'

test('membership covers sessions up to the paid-until date', () => {
  assert.equal(isMember({ paidUntil: '2026-12-31' }, '2026-12-31'), true)
  assert.equal(isMember({ paidUntil: '2026-12-31' }, '2027-01-01'), false)
  assert.equal(isMember({ paidUntil: null }, '2026-12-01'), false)
})

test('members and concessions get money off', () => {
  assert.equal(sessionFee({ paidUntil: null, concession: false }, 'evening', '2026-12-02'), 1100)
  assert.equal(
    sessionFee({ paidUntil: '2027-01-01', concession: false }, 'evening', '2026-12-02'),
    900,
  )
  assert.equal(
    sessionFee({ paidUntil: '2027-01-01', concession: true }, 'long pose', '2026-12-02'),
    1250,
  )
})

test('the drop-in price is a non-member evening', () => {
  assert.equal(DROP_IN, 1100)
})
