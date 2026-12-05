import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { addEntry, balances, parseAmount, readLedger, splitCsvLine } from '../src/ledger.mjs'

test('amounts are read however the treasurer wrote them', () => {
  assert.equal(parseAmount('85.00'), 8500)
  assert.equal(parseAmount('£85'), 8500)
  assert.equal(parseAmount('4.5'), 450)
  assert.equal(parseAmount('-£1,000.00'), -100000)
  assert.equal(parseAmount('19.99'), 1999)
})

test('quoted fields may contain commas', () => {
  assert.deepEqual(splitCsvLine('2026-05-23,Jean,"Raffle, spring",5.00'), [
    '2026-05-23',
    'Jean',
    'Raffle, spring',
    '5.00',
  ])
})

test('a payment added to the ledger reduces the balance', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'ledger-')), 'ledger.csv')
  writeFileSync(file, 'date,member,item,amount\n2026-04-01,Jean,Subs,85.00\n')
  addEntry({ date: '2026-04-04', member: 'Jean', item: 'Payment', pence: -4000 }, file)
  assert.match(readFileSync(file, 'utf8'), /2026-04-04,Jean,Payment,-40\.00/)
  assert.equal(balances(readLedger(file)).get('Jean'), 4500)
})

test('the club ledger balances to the outstanding total', () => {
  const owed = [...balances(readLedger()).values()].filter((pence) => pence > 0)
  assert.equal(
    owed.reduce((sum, pence) => sum + pence, 0),
    10385,
  )
})
