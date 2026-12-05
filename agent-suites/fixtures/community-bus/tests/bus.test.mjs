import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildPage } from '../src/build-web.mjs'
import { reminderText } from '../src/sms.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('the reminder says where, when and who to ring', () => {
  const service = JSON.parse(read('data/service.json'))
  const text = reminderText({ to: 'Helston market', date: '2026-12-07' }, service)
  assert.equal(
    text,
    "Lizard Community Bus: your seat to Helston market is booked for 2026-12-07. Can't make it? Ring 01326 290415.",
  )
})

test('the built page is up to date with its template', () => {
  assert.equal(read('web/index.html'), buildPage(read('web/index.template.html')))
})
