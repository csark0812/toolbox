import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ageOn, bestTimes, entries, parseTime } from '../src/gala.mjs'

test('times are read in seconds or in minutes and seconds', () => {
  assert.equal(parseTime('35.62'), 3562)
  assert.equal(parseTime('0:35.62'), 3562)
  assert.equal(parseTime('1:17.10'), 7710)
})

test('age counts whole years', () => {
  assert.equal(ageOn('2015-06-20', '2027-06-19'), 11)
  assert.equal(ageOn('2015-06-20', '2027-06-20'), 12)
})

test('the best time counts', () => {
  const best = bestTimes([
    { swimmer: 'Ann', event: '50 free', time: '36.10' },
    { swimmer: 'Ann', event: '50 free', time: '0:35.40' },
  ])
  assert.equal(best.get('Ann|50 free'), 3540)
})

test('a swimmer under the standard is entered', () => {
  const list = entries({
    swimmers: [{ name: 'Ann', born: '2014-01-05', sex: 'F' }],
    times: [{ swimmer: 'Ann', event: '50 free', time: '33.00' }],
    standards: { girls: { '50 free': { 13: '33.50' } }, boys: {} },
    gala: { firstDay: '2027-02-13' },
  })
  assert.equal(list.length, 1)
})
