import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mentions, nameIndex } from '../src/names.mjs'

test('whole words in any case', () => {
  assert.equal(mentions('Thanks to MARY ELLIS for the flowers', 'Mary Ellis'), true)
  assert.equal(mentions("Price's bakery", 'Price'), true)
  assert.equal(mentions('the Lloyd-Jones family', 'Jones'), true)
  assert.equal(mentions('Pricey mince pies', 'Price'), false)
  assert.equal(mentions('Mary\nEllis', 'Mary Ellis'), false)
})

test('pages in issue order, and names with no mentions are kept', () => {
  const issues = [
    { issue: '2025-01', pages: ['nothing here', 'Ann Jones'] },
    { issue: '2025-02', pages: ['ann jones again'] },
  ]
  assert.deepEqual(nameIndex(issues, ['Ann Jones', 'Bevan']), [
    { name: 'Ann Jones', pages: ['2025-01 p2', '2025-02 p1'] },
    { name: 'Bevan', pages: [] },
  ])
})
