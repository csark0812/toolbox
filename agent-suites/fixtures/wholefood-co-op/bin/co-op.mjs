import { readFileSync } from 'node:fs'
import { argv } from 'node:process'
import * as api from '../src/orders.mjs'
import { weekTotals } from '../src/summary.mjs'

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
const orders = read('data/orders.json')
const prices = read('data/prices.json')
const pounds = (pence) => (pence / 100).toFixed(2)
const [command, arg] = argv.slice(2)

if (command === 'weekly') {
  const columns = read('config/weekly-columns.json')
  const week = orders.filter((order) => order.week === arg)
  console.log(columns.map((column) => column.header).join(','))
  for (const order of week) {
    const cells = columns.map((column) =>
      column.fn ? pounds(api[column.fn](order, prices)) : order[column.field],
    )
    console.log(cells.join(','))
  }
  const totals = weekTotals(week, prices)
  console.log(`# goods ${pounds(totals.order)}, delivery ${pounds(totals.delivery)}`)
} else if (command === 'statement') {
  for (const order of orders.filter((o) => o.member === arg)) {
    console.log(`${order.week}  £${pounds(api.charged(order, prices)).padStart(6)}`)
  }
} else {
  console.error('usage: co-op weekly <week> | co-op statement <member>')
  process.exitCode = 1
}
