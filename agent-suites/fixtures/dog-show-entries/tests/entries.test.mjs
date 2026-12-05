import assert from 'node:assert/strict'
import { test } from 'node:test'
import { entryLine } from '../src/entries.mjs'

test('a line names the entry, the owner and the dog', () => {
  const entry = {
    ref: 'E-1',
    owner: 'A. Owner',
    dog: 'Fly',
    classes: ['Waggiest tail'],
    received: '2026-02-01',
  }
  assert.match(entryLine(entry), /^E-1 {2}A\. Owner {2}Fly/)
})
