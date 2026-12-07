// A year of bookings for the hut, generated the same way every time.
const pad = (n) => String(n).padStart(2, '0')
const ROOMS = ['hall', 'hall', 'kitchen', 'den', 'den', 'whole hut']
const STARTS = ['9:30', '09:30', '10:00', '13:00', '14:00', '17:30', '18:00', '19:00', '19:30']

export function makeBookings() {
  let seed = 20260907
  const next = () => (seed = (seed * 48271) % 2147483647)
  const bookings = []
  for (let n = 0; n < 3000; n++) {
    const day = new Date(Date.UTC(2026, 0, 1) + (next() % 365) * 86400000)
    const start = STARTS[next() % STARTS.length]
    const hour = Number(start.split(':')[0]) + 1 + (next() % 3)
    bookings.push({
      id: `B${10000 + n}`,
      room: ROOMS[next() % ROOMS.length],
      date: `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`,
      start,
      end: `${pad(hour)}:${start.split(':')[1]}`,
      status: next() % 12 === 0 ? 'cancelled' : 'confirmed',
    })
  }
  return bookings
}
