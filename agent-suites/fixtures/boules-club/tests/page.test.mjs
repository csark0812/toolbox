import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('the form offers the three memberships with this year’s prices', () => {
  const options = [...page.matchAll(/name="membership" value="(\w+)"/g)].map((m) => m[1])
  assert.deepEqual(options, ['full', 'junior', 'family'])
  for (const price of ['£30 a year', '£10 a year', '£50 a year']) assert.ok(page.includes(price))
})

test('the skip link goes to the joining form', () => {
  assert.match(page, /<a class="skip" href="#join">/)
  assert.match(page, /<section id="join">/)
})
