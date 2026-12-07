import assert from 'node:assert/strict'
import { test } from 'node:test'
import { teasRota } from '../src/rota.mjs'

const families = [
  { name: 'A', cannot: [] },
  { name: 'B', cannot: [] },
  { name: 'C', cannot: [] },
]

test('families take turns at home matches', () => {
  const fixtures = ['2026-05-02', '2026-05-09', '2026-05-16', '2026-05-23'].map((date) => ({
    date,
    opponent: 'X',
    venue: 'home',
  }))
  assert.deepEqual(
    teasRota(families, fixtures).map((entry) => entry.family),
    ['A', 'B', 'C', 'A'],
  )
})

test('away matches have no teas', () => {
  const rota = teasRota(families, [{ date: '2026-05-02', opponent: 'X', venue: 'away' }])
  assert.deepEqual(rota, [])
})
