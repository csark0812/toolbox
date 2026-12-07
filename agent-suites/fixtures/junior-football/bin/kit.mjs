import { loadKitOrders, loadTeams } from '../src/data.mjs'

const teams = loadTeams()
for (const team of teams) {
  const orders = loadKitOrders().filter((order) => order.team === team.code)
  if (!orders.length) continue
  console.log(`${team.name} (${team.code})`)
  for (const order of orders)
    console.log(`  ${order.order}  ${order.child.padEnd(18)} ${order.item} ${order.size}`)
}
