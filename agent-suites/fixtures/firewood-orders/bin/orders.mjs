import { pounds } from '../src/money.mjs'
import { loadOrders, orderPrice } from '../src/orders.mjs'

for (const order of loadOrders())
  console.log(
    `${order.id} ${order.name}: ${order.qty_m3} m³ ${order.wood} ${pounds(orderPrice(order))} (${order.paid})`,
  )
