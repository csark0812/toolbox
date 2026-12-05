import assert from 'node:assert/strict'
import { test } from 'node:test'
import { postageFor, postageStep } from '../src/postage.mjs'

test('weights are rounded up to the next 100 g before banding', () => {
  assert.equal(postageFor(1000), 345)
  assert.equal(postageFor(1001), 495)
  assert.equal(postageFor(1950), 495)
  assert.equal(postageFor(2001), 695)
})

test('a parcel over 20 kg cannot be posted', () => {
  assert.throws(() => postageFor(20001), /Too heavy/)
})

test('postage is per box', () => {
  const parcel = postageStep({}, { boxes: [{ grams: 900 }, { grams: 1500 }] })
  assert.equal(parcel.postage, 345 + 495)
})
