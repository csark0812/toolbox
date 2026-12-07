// Finds bookings that clash. See README.md for the rules.
export const WHOLE_HUT = 'whole hut'

const sameSpace = (a, b) => a.room === b.room || a.room === WHOLE_HUT || b.room === WHOLE_HUT

/** Whether two bookings overlap in time on the same day. */
export function overlaps(a, b) {
  const aStart = new Date(`${a.date}T${a.start}`)
  const aEnd = new Date(`${a.date}T${a.end}`)
  const bStart = new Date(`${b.date}T${b.start}`)
  const bEnd = new Date(`${b.date}T${b.end}`)
  return a.date === b.date && aStart < bEnd && bStart < aEnd
}

/** Pairs of clashing booking ids, `[first, second]`, in the order the bookings were typed in. */
export function clashes(bookings) {
  const found = []
  for (let i = 0; i < bookings.length; i++) {
    for (let j = i + 1; j < bookings.length; j++) {
      const a = bookings[i]
      const b = bookings[j]
      if (a.status === 'cancelled' || b.status === 'cancelled') continue
      if (sameSpace(a, b) && overlaps(a, b)) found.push([a.id, b.id])
    }
  }
  return found
}
