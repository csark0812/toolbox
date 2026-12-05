import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invoiceLine } from '../src/invoice.mjs'

test('an invoice line gives the pupil, the lessons and the cost of the term', () => {
  const pupil = { id: 'p-1', name: 'A. Pupil', family: 'f-1', lessons: 10, minutes: 30 }
  assert.equal(invoiceLine(pupil), 'A. Pupil  10 lessons  £180.00')
})
