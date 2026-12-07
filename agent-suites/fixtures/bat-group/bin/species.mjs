import { readFileSync } from 'node:fs'
import { parseRecords } from '../src/records.mjs'

const records = parseRecords(readFileSync(new URL('../data/records.csv', import.meta.url), 'utf8'))
const counts = new Map()
for (const record of records) {
  const name = record.species.toLowerCase()
  counts.set(name, (counts.get(name) ?? 0) + 1)
}
for (const [name, count] of [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))
  console.log(`${String(count).padStart(3)}  ${name}`)
