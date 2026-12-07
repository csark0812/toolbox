import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('every lantern has a badge with its note', () => {
  const cards = page.split('<li class="lantern-card">').slice(1)
  assert.equal(cards.length, 6)
  for (const card of cards) {
    assert.match(card, /<button class="badge" type="button">/)
    assert.match(card, /<p class="tip">/)
  }
})

test('the menu and the hero both open the route map', () => {
  assert.equal(page.match(/href="#route-map"/g).length, 2)
  assert.match(page, /id="route-map"/)
})
