import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boxesFor, packingStep } from '../src/packing.mjs'

test('the smallest box that takes the jars', () => {
  assert.deepEqual(
    boxesFor(4).map((box) => box.name),
    ['small'],
  )
  assert.deepEqual(
    boxesFor(5).map((box) => box.name),
    ['medium'],
  )
  assert.deepEqual(
    boxesFor(25).map((box) => box.name),
    ['large', 'large', 'large'],
  )
})

test('jars are shared out between boxes', () => {
  const parcel = packingStep({ items: [{ size: '227g', qty: 13 }] }, {})
  assert.deepEqual(
    parcel.boxes.map((box) => box.grams),
    [340 + 7 * 390, 340 + 6 * 390],
  )
})
