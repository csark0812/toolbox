import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handle } from '../src/api.mjs'
import { loadStore } from '../src/store.mjs'

const get = (customerId) =>
  handle({ customerId, method: 'GET', path: '/me/subscription', today: '2026-08-01' }, loadStore())

test('a subscriber sees their own subscription', () => {
  const response = get('c-1')
  assert.equal(response.status, 200)
  assert.equal(response.body.loaf, 'white bloomer')
})

test('anyone else is answered 404', () => {
  assert.equal(get('c-9').status, 404)
})
