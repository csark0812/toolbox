import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseSales } from '../src/sales.mjs'

test('sales are read from the sheet', () => {
  const sales = parseSales('id,time,stall,item,price\nS-001,10:02,Books,Atlas,£1\n')
  assert.deepEqual(sales, [
    { id: 'S-001', time: '10:02', stall: 'Books', item: 'Atlas', price: '£1' },
  ])
})
