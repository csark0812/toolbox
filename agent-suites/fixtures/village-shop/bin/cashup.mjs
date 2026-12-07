import { readFileSync } from 'node:fs'
import { cashUp, parseTill, pounds } from '../src/cashup.mjs'

const read = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8')
const rows = parseTill(read('till.csv'))
const counts = JSON.parse(read('counts.json'))
const only = process.argv[2]
let total = 0
for (const day of cashUp(rows, counts).filter((entry) => !only || entry.date === only)) {
  total += day.difference
  const state =
    day.difference === 0
      ? 'balanced'
      : `${pounds(Math.abs(day.difference))} ${day.difference < 0 ? 'short' : 'over'}`
  console.log(
    `${day.date}  expected ${pounds(day.expected)}  counted ${pounds(day.counted)}  ${state}`,
  )
}
if (!only)
  console.log(
    `Week: ${total === 0 ? 'balanced' : `${pounds(Math.abs(total))} ${total < 0 ? 'short' : 'over'}`}`,
  )
