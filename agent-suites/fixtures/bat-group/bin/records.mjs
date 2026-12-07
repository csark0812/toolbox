import { readFileSync } from 'node:fs'
import { parseRecords } from '../src/records.mjs'

const records = parseRecords(readFileSync(new URL('../data/records.csv', import.meta.url), 'utf8'))
for (const record of records)
  console.log(
    `${record.id}  ${record.date}  ${record.species.padEnd(20)} ${record.gridref.trim().padEnd(16)} ${record.recorder}`,
  )
