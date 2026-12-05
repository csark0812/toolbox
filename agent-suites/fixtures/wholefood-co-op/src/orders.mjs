// Members' orders at the Brook Street wholefood co-op. Amounts are in pence.
export const DELIVERY_PENCE = 250
export const FREE_DELIVERY_FROM = 3000

/** What the goods in an order cost: quantity times the price of each line. */
export function orderTotal(order, prices) {
  let pence = 0
  for (const line of order.lines) {
    const price = prices[line.item]
    if (price === undefined) throw new Error(`No price for ${line.item}`)
    pence += Math.round(line.qty * price)
  }
  return pence
}

/** The delivery charge: nothing for collection or for goods over £30. */
export function deliveryTotal(order, prices) {
  if (!order.delivery) return 0
  return goods(order, prices) >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PENCE
}

// A closed order keeps the goods figure it was charged at (`orderTotal` on the stored order),
// because prices change from week to week.
const goods = (order, prices) => order.orderTotal ?? orderTotal(order, prices)

/** What a member was charged for an order, delivery included. */
export function charged(order, prices) {
  return goods(order, prices) + deliveryTotal(order, prices)
}
