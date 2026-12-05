import assert from 'node:assert/strict'
import { test } from 'node:test'
import { category, formatTime, netSeconds, results } from '../src/results.mjs'

test('time runs from the start mat to the finish', () => {
  const runner = { wave: 'A', startMat: '09:30:20', finish: '10:15:05' }
  assert.equal(netSeconds(runner), 44 * 60 + 45)
})

test('a missed start mat in wave A counts from 09:30', () => {
  assert.equal(netSeconds({ wave: 'A', startMat: '', finish: '10:20:00' }), 50 * 60)
})

test('categories', () => {
  assert.equal(category('1995-01-01'), 'Senior')
  assert.equal(category('1980-01-01'), 'V40')
  assert.equal(category('1970-01-01'), 'V50')
  assert.equal(category('1950-01-01'), 'V60')
})

test('times over an hour', () => {
  assert.equal(formatTime(3725), '1:02:05')
  assert.equal(formatTime(2405), '40:05')
})

test('non-finishers are left out', () => {
  const rows = results([
    { bib: 1, wave: 'A', dob: '1990-01-01', startMat: '09:30:00', finish: '' },
    { bib: 2, wave: 'A', dob: '1990-01-01', startMat: '09:30:00', finish: '10:10:00' },
  ])
  assert.deepEqual(
    rows.map((row) => row.bib),
    [2],
  )
})
