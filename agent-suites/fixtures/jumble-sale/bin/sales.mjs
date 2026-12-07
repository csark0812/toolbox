import { readFileSync } from 'node:fs'
import { parseSales } from '../src/sales.mjs'

const sales = parseSales(readFileSync(new URL('../data/sales.csv', import.meta.url), 'utf8'))
for (const sale of sales)
  console.log(
    `${sale.id}  ${sale.time}  ${sale.stall.padEnd(12)} ${sale.item.padEnd(32)} ${sale.price.trim()}`,
  )
