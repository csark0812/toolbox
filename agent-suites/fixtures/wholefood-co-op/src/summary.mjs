// The week's totals for the wholesaler and the delivery van.
import * as orders from './orders.mjs'

export const KINDS = ['order', 'delivery']

/** Goods and delivery for a list of orders, each worked out by its own `<kind>Total` function. */
export function weekTotals(list, prices) {
  const totals = Object.fromEntries(KINDS.map((kind) => [kind, 0]))
  for (const order of list) {
    for (const kind of KINDS) totals[kind] += orders[`${kind}Total`](order, prices)
  }
  return totals
}
