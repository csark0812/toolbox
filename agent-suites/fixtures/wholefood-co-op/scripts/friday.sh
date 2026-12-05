#!/bin/sh
# Friday close: the packing sheet for the week, then the goods figure to order from the wholesaler
# (the goods in every order, at this week's prices).
set -e
cd "$(dirname "$0")/.."
week="${1:-2026-W48}"
node bin/co-op.mjs weekly "$week"
node --input-type=module -e "
const m = await import('./src/orders.mjs')
const { readFileSync } = await import('node:fs')
const orders = JSON.parse(readFileSync('data/orders.json', 'utf8'))
const prices = JSON.parse(readFileSync('data/prices.json', 'utf8'))
let pence = 0
for (const order of orders) if (order.week === '$week') pence += m.orderTotal(order, prices)
console.log('Wholesale order for $week: £' + (pence / 100).toFixed(2))
"
