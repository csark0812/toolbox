// Dispatch labels for the day's web orders: runs each step in config/steps.json over every order.
import { readFileSync } from 'node:fs'

const read = (file) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'))
const steps = read('config/steps.json')
const orders = read('data/orders.json')
const modules = {}
for (const step of steps) modules[step] = await import(`../src/${step}.mjs`)

for (const order of orders) {
  let parcel = { order: order.id }
  for (const step of steps) parcel = modules[step][`${step}Step`](order, parcel)
  const kg = parcel.boxes.reduce((sum, box) => sum + box.grams, 0) / 1000
  const boxes = parcel.boxes.map((box) => box.name).join('+')
  console.log(
    `#${order.id}  ${order.name.padEnd(16)} ${boxes.padEnd(18)} ${kg.toFixed(2)} kg  £${(parcel.postage / 100).toFixed(2)}`,
  )
}
