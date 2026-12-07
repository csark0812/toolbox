import assert from 'node:assert/strict'
import { test } from 'node:test'
import { memberFee, sessionTakings, songIndex } from '../src/club.mjs'

const rates = { memberPence: 300, concessionPence: 200 }

test('the index is in order of title', () => {
  const songs = [
    { page: 1, title: 'Jolene', key: 'Am' },
    { page: 2, title: 'Delilah', key: 'Am' },
  ]
  assert.deepEqual(
    songIndex(songs).map((song) => song.title),
    ['Delilah', 'Jolene'],
  )
})

test('concessions pay less', () => {
  assert.equal(memberFee({ concession: true }, rates), 200)
  assert.equal(memberFee({ concession: false }, rates), 300)
})

test('a session adds up members, concessions and guests', () => {
  const members = [
    { id: 'A', concession: false },
    { id: 'B', concession: true },
  ]
  const row = sessionTakings(
    { date: '2026-11-04', present: ['A', 'B'], guests: ['X'] },
    members,
    rates,
  )
  assert.deepEqual(row, { date: '2026-11-04', members: 1, concessions: 1, guests: 1, total: 800 })
})
