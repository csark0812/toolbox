// Guests pay the member rate.
export const GUEST_PENCE = 300

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`

// The songbook index: songs in alphabetical order of title.
export function songIndex(songs) {
  return [...songs].sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0))
}

// What one member pays for a session.
export const memberFee = (member, rates) =>
  member.concession ? rates.concessionPence : rates.memberPence

// What should be in the tin for one session.
export function sessionTakings(session, members, rates) {
  const byId = new Map(members.map((member) => [member.id, member]))
  const present = session.present.map((id) => byId.get(id))
  const concessions = present.filter((member) => member.concession).length
  const total =
    present.reduce((sum, member) => sum + memberFee(member, rates), 0) +
    session.guests.length * GUEST_PENCE
  return {
    date: session.date,
    members: present.length - concessions,
    concessions,
    guests: session.guests.length,
    total,
  }
}
