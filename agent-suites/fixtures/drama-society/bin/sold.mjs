import { show, sold } from '../src/tickets.mjs'

const { title, seats, performances } = show()
const tickets = sold()
console.log(title)
for (const [number, when] of Object.entries(performances)) {
  const count = tickets.filter((ticket) => ticket.performance === Number(number)).length
  console.log(`${number}  ${when}  ${String(count).padStart(3)} sold  ${seats - count} left`)
}
