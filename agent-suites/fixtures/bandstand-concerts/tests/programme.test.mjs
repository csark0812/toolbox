import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const concerts = page.split('<li class="concert">').slice(1)

test('the programme lists the eight summer concerts', () => {
  assert.equal(concerts.length, 8)
})

test('every concert has a date and a band', () => {
  for (const concert of concerts) {
    assert.match(concert, /<p class="date">Sunday \d+ \w+, 3pm<\/p>/)
    assert.match(concert, /<h3>[^<]+<\/h3>/)
  }
})
