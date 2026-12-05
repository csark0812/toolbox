import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalogueLines } from '../src/catalogue.mjs'

test('the catalogue is sorted by crop and then variety', () => {
  const lines = catalogueLines([
    { id: 'S-2', crop: 'Pea', variety: 'Meteor', packets: 2, sow: 'Oct-Nov' },
    { id: 'S-1', crop: 'Carrot', variety: 'Early Nantes', packets: 4, sow: 'Mar-Jul' },
  ])
  assert.match(lines[0], /^S-1 {2}Carrot/)
  assert.match(lines[1], /^S-2 {2}Pea/)
})
