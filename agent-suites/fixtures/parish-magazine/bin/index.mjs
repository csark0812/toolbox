import { readFileSync } from 'node:fs'
import { nameIndex } from '../src/names.mjs'

const { issues, names } = JSON.parse(
  readFileSync(new URL('../data/archive.json', import.meta.url), 'utf8'),
)
for (const row of nameIndex(issues, names)) {
  console.log(`${row.name.padEnd(14)} ${row.pages.length ? row.pages.join(', ') : '-'}`)
}
