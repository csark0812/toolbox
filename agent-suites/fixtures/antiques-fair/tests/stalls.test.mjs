import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stallLine } from '../src/stalls.mjs'

test('each table is £25.00', () => {
  assert.equal(stallLine({ name: 'Brass Rubbings', tables: 2 }), 'Brass Rubbings: 2 tables £50.00')
})

test('a single table says table', () => {
  assert.equal(stallLine({ name: 'Cigarette Cards', tables: 1 }), 'Cigarette Cards: 1 table £25.00')
})
