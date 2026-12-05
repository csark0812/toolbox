import assert from 'node:assert/strict'
import { test } from 'node:test'
import { owed, prizePence } from '../src/prizes.mjs'

test('open classes pay £3, £2 and £1', () => {
  assert.equal(prizePence('1', 'open'), 300)
  assert.equal(prizePence('2', 'open'), 200)
  assert.equal(prizePence('3', 'open'), 100)
})

test('junior classes pay half', () => {
  assert.equal(prizePence('1', 'junior'), 150)
  assert.equal(prizePence('3', 'junior'), 50)
})

test('commended cards and unplaced exhibits carry no money', () => {
  assert.equal(prizePence('HC', 'open'), 0)
  assert.equal(prizePence('C', 'open'), 0)
  assert.equal(prizePence('', 'open'), 0)
})

test('an exhibitor collects for every placed exhibit', () => {
  const classes = [
    { class: '1', section: 'open' },
    { class: '21', section: 'junior' },
  ]
  const results = [
    { entry: 'E-1', class: '1', exhibitor: 'Ann', place: '1' },
    { entry: 'E-2', class: '1', exhibitor: 'Ann', place: '3' },
    { entry: 'E-3', class: '21', exhibitor: 'Ann', place: '2' },
  ]
  assert.deepEqual(owed(results, classes), new Map([['Ann', 500]]))
})
