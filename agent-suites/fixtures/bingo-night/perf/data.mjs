// A busy Friday: 1,500 tickets and several games, generated the same way every time.
function generator(seed) {
  return () => (seed = (seed * 48271) % 2147483647)
}

function makeTicket(next, id) {
  const pool = Array.from({ length: 90 }, (_, i) => i + 1)
  const numbers = []
  for (let i = 0; i < 15; i++) numbers.push(pool.splice(next() % pool.length, 1)[0])
  const rows = [numbers.slice(0, 5), numbers.slice(5, 10), numbers.slice(10)]
  return { id, rows: rows.map((row) => row.sort((a, b) => a - b)) }
}

export function makeNight() {
  const next = generator(20261204)
  const tickets = Array.from({ length: 1500 }, (_, i) => makeTicket(next, `T${1001 + i}`))
  const games = []
  for (let g = 0; g < 4; g++) {
    const balls = Array.from({ length: 90 }, (_, i) => i + 1)
    for (let i = balls.length - 1; i > 0; i--) {
      const j = next() % (i + 1)
      ;[balls[i], balls[j]] = [balls[j], balls[i]]
    }
    games.push(balls)
  }
  return { tickets, games }
}
