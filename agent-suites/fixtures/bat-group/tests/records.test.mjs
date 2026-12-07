import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseRecords } from '../src/records.mjs'

test('records are read from the sheet', () => {
  const records = parseRecords(
    'id,date,species,gridref,recorder\nR-1,2026-05-02,Noctule,SW 45 33,Kit\n',
  )
  assert.deepEqual(records, [
    { id: 'R-1', date: '2026-05-02', species: 'Noctule', gridref: 'SW 45 33', recorder: 'Kit' },
  ])
})
