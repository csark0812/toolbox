// Dates in the members list are written the British way, dd/mm/yyyy.
const parts = (text) => text.split('/').map(Number)

const ukDate = (iso) => iso.split('-').reverse().join('/')

// Age in whole years on an ISO date.
export function ageOn(born, iso) {
  const [d, m, y] = parts(born)
  const [Y, M, D] = iso.split('-').map(Number)
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0)
}

// Subs count as paid if they were paid in the twelve months up to the meeting: on or after the
// same date a year before.
export function paidUp(lastPaid, iso) {
  if (!lastPaid) return false
  const [Y, M, D] = iso.split('-')
  const yearBefore = ukDate(`${Number(Y) - 1}-${M}-${D}`)
  return lastPaid >= yearBefore
}

export const canVote = (member, iso) =>
  member.type === 'honorary' || (ageOn(member.born, iso) >= 18 && paidUp(member.lastPaid, iso))

export const quorumFor = (voters) => Math.ceil(voters / 3)

export function parseMembers(text) {
  const [, ...lines] = text.trim().split('\n')
  return lines.map((line) => {
    const [name, born, type, lastPaid] = line.split(',')
    return { name, born, type, lastPaid }
  })
}
