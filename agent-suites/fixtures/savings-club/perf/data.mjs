// A year of payments from the whole club, generated the same way every time.
const pad = (n) => String(n).padStart(2, '0')
const FIRST = ['Ada', 'Bill', 'Carol', 'Dev', 'Elsie', 'Frank', 'Gita', 'Harry', 'Iris', 'Joe']
const LAST = ['Brown', 'Shaw', 'Okafor', 'Price', 'Walsh', 'Lee']

export function makePayments() {
  let seed = 20261105
  const next = () => (seed = (seed * 48271) % 2147483647)
  const members = []
  for (const last of LAST) for (const first of FIRST) members.push(`${first} ${last}`)
  const payments = []
  const start = Date.parse('2026-01-05T00:00:00Z')
  for (const member of members.slice(0, 45)) {
    const weekly = 200 + (next() % 9) * 100
    for (let day = -10; day < 340; day += 3 + (next() % 9)) {
      const date = new Date(start + day * 86400000)
      const stamp = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
      const roll = next() % 50
      // Now and then a member takes some out.
      const pence = roll === 0 ? -(500 + (next() % 20) * 100) : weekly + (next() % 3) * 50
      payments.push({ member, date: stamp, pence })
    }
  }
  // Payments are keyed in from the paying-in book, so the file isn't in date order.
  for (let i = payments.length - 1; i > 0; i--) {
    const j = next() % (i + 1)
    ;[payments[i], payments[j]] = [payments[j], payments[i]]
  }
  return payments
}
