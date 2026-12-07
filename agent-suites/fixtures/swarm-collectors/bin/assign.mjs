import { readFileSync } from 'node:fs'
import { assignSwarms } from '../src/assign.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const reports = read('reports.json')
const rows = assignSwarms(reports, read('collectors.json'))
rows.forEach((row, i) => {
  const where = row.km === null ? 'phone round' : `${row.km.toFixed(1)} km`
  console.log(`${reports[i].day}  ${row.report.padEnd(26)}${row.collector.padEnd(14)}${where}`)
})
