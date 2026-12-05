import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sheetLine } from '../src/sheet.mjs'

const entry = {
  ref: 'NB-1',
  hirer: 'A. Hirer',
  boat: 'Coot',
  hoursOut: '10.0',
  hoursBack: '20.0',
  refuelled: false,
}

test('a sheet line names the booking, the boat and the hirer', () => {
  assert.match(sheetLine(entry), /^NB-1 {2}Coot {2}A\. Hirer/)
})
