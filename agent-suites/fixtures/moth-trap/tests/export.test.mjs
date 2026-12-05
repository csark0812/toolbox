import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lookUp, toCsv, ukDate } from '../src/export.mjs'

const checklist = [
  { code: '2107', name: 'Large Yellow Underwing' },
  { code: '2107a', name: 'large yellow underwing' },
]

test('dates are day/month/year', () => {
  assert.equal(ukDate('2026-07-04'), '04/07/2026')
})

test('names are looked up ignoring case and spaces; the first entry wins', () => {
  assert.equal(lookUp(checklist, ' LARGE yellow underwing ').code, '2107')
  assert.equal(lookUp(checklist, 'Rosy Footman'), undefined)
})

test('sorted by date then site, with unchecked names and quoted fields', () => {
  const csv = toCsv(
    [
      { date: '2026-07-14', site: 'Hall Farm, east', species: 'x', count: 1, recorder: 'A' },
      {
        date: '2026-07-03',
        site: 'Wood',
        species: 'large yellow underwing',
        count: 2,
        recorder: 'B',
      },
    ],
    checklist,
  )
  assert.equal(
    csv,
    [
      'date,code,species,count,site,recorder',
      '03/07/2026,2107,Large Yellow Underwing,2,Wood,B',
      '14/07/2026,,x (unchecked),1,"Hall Farm, east",A',
      '',
    ].join('\n'),
  )
})
