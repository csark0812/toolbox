import { readFileSync } from 'node:fs'

/** Pence a cubic metre. */
export const PRICE_PENCE = { hardwood: 9500, softwood: 7000 }

/** Rows of the order form's CSV export as objects; every field is text, as exported. */
export function parseOrders(text) {
  const [header, ...rows] = text.trim().split('\n')
  const keys = header.split(',')
  return rows.map((row) => Object.fromEntries(row.split(',').map((value, i) => [keys[i], value])))
}

export function loadOrders(path = new URL('../data/orders.csv', import.meta.url)) {
  return parseOrders(readFileSync(path, 'utf8'))
}

/** What an order costs. */
export const orderPrice = (order) => Math.round(Number(order.qty_m3) * PRICE_PENCE[order.wood])
