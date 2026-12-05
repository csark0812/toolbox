import { readFileSync } from 'node:fs'
import { entries, parseCsv } from '../src/gala.mjs'

const text = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8')
const gala = JSON.parse(text('gala.json'))
const list = entries({
  swimmers: parseCsv(text('swimmers.csv')),
  times: parseCsv(text('times.csv')),
  standards: JSON.parse(text('standards.json')),
  gala,
})

const seconds = (hundredths) => (hundredths / 100).toFixed(2)
console.log(`${gala.name}, entries close ${gala.entriesClose}`)
for (const entry of list)
  console.log(
    `${entry.name.padEnd(18)} ${String(entry.age).padStart(2)}  ${entry.event.padEnd(10)} ${seconds(entry.time).padStart(6)}  (standard ${entry.standard})`,
  )
const fee = list.length * gala.entryFeePence
console.log(`${list.length} entries, cheque for £${(fee / 100).toFixed(2)}`)
