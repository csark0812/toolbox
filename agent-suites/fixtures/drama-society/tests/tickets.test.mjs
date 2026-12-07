import assert from 'node:assert/strict'
import { test } from 'node:test'
import { show, sold } from '../src/tickets.mjs'

test('every ticket sold is for a performance of the show', () => {
  const { performances } = show()
  for (const ticket of sold()) assert.ok(performances[ticket.performance], ticket.code)
})

test('no seat is sold twice for a performance', () => {
  const seen = new Set()
  for (const ticket of sold()) {
    const key = `${ticket.performance}/${ticket.seat}`
    assert.ok(!seen.has(key), key)
    seen.add(key)
  }
})
