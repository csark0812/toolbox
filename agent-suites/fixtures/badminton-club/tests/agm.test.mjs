import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ageOn, canVote, paidUp, quorumFor } from '../src/agm.mjs'

test('age counts whole years', () => {
  assert.equal(ageOn('03/12/2008', '2026-12-03'), 18)
  assert.equal(ageOn('04/12/2008', '2026-12-03'), 17)
})

test('subs paid in the last twelve months count', () => {
  assert.equal(paidUp('15/06/2026', '2026-12-03'), true)
  assert.equal(paidUp('01/06/2025', '2026-12-03'), false)
  assert.equal(paidUp('', '2026-12-03'), false)
})

test('honorary members always vote; juniors never do', () => {
  assert.equal(canVote({ type: 'honorary', born: '01/01/1940', lastPaid: '' }, '2026-12-03'), true)
  assert.equal(
    canVote({ type: 'member', born: '01/01/2012', lastPaid: '20/11/2026' }, '2026-12-03'),
    false,
  )
})

test('a third of the voters, rounded up, make a quorum', () => {
  assert.equal(quorumFor(30), 10)
  assert.equal(quorumFor(31), 11)
})
