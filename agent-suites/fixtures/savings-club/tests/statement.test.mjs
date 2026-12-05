import assert from 'node:assert/strict'
import { test } from 'node:test'
import { statement, weekOf } from '../src/statement.mjs'

test('weeks start on 5 January; earlier payments count in week 0', () => {
  assert.equal(weekOf('2026-01-05'), 0)
  assert.equal(weekOf('2026-01-11'), 0)
  assert.equal(weekOf('2026-01-12'), 1)
  assert.equal(weekOf('2025-12-20'), 0)
})

test('interest is added weekly and compounds', () => {
  const [row] = statement([{ member: 'Ann', date: '2026-01-05', pence: 10000 }], 3)
  assert.deepEqual(row.balances, [10008, 10016, 10024])
  assert.equal(row.interest, 24)
})

test('members come out in name order', () => {
  const rows = statement(
    [
      { member: 'Zoe', date: '2026-01-05', pence: 100 },
      { member: 'Al', date: '2026-01-05', pence: 100 },
    ],
    1,
  )
  assert.deepEqual(
    rows.map((row) => row.member),
    ['Al', 'Zoe'],
  )
})

test('no interest on a balance at or below zero', () => {
  const [row] = statement(
    [
      { member: 'Ann', date: '2026-01-05', pence: 500 },
      { member: 'Ann', date: '2026-01-12', pence: -900 },
    ],
    3,
  )
  assert.deepEqual(row.balances, [500, -400, -400])
})
