/** Three courts, four players a court. */
export const PLACES = 12
/** A block of 10 nights is £45.00. */
export const NIGHT_PENCE = 450

function find(list, id, what) {
  const item = list.find((entry) => entry.id === id)
  if (!item) throw new Error(`No ${what} ${id}`)
  return item
}

/** Book a member onto a club night, or onto its waiting list when the night is full. */
export function book(store, nightId, memberId) {
  const night = find(store.nights, nightId, 'night')
  const member = find(store.members, memberId, 'member')
  if (night.cancelled) return { status: 409, error: 'That night is cancelled' }
  if (night.booked.includes(memberId) || night.waiting.includes(memberId))
    return { status: 409, error: 'Already booked' }
  if (night.booked.length >= PLACES) {
    night.waiting.push(memberId)
    return { status: 202, waiting: night.waiting.length }
  }
  if (member.credit < NIGHT_PENCE) return { status: 402, error: 'Not enough credit' }
  member.credit -= NIGHT_PENCE
  night.booked.push(memberId)
  return { status: 201, place: night.booked.length }
}

export const placesLeft = (night) => (night.cancelled ? 0 : PLACES - night.booked.length)
