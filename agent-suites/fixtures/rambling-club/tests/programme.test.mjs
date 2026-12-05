import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inDateOrder, programmeLine } from '../src/programme.mjs'

test('walks are listed by date, keeping the order of walks on the same day', () => {
  const walks = [
    { id: 'A', date: '2027-02-06' },
    { id: 'B', date: '2027-01-09' },
    { id: 'C', date: '2027-02-06' },
  ]
  assert.deepEqual(
    inDateOrder(walks).map((walk) => walk.id),
    ['B', 'A', 'C'],
  )
})

test('a programme line names the walk, its length and its leader', () => {
  const walk = {
    date: '2027-01-09',
    name: 'Carn Brea circular',
    distance: '8 km',
    ascent: '350 m',
    leader: 'Jan',
  }
  assert.equal(programmeLine(walk), '2027-01-09  Carn Brea circular (8 km, 350 m), led by Jan')
})
