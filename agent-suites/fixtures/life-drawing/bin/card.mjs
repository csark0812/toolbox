import { pounds, RATES } from '../src/fees.mjs'
import { DROP_IN, sessionFee } from '../src/members.mjs'

const date = '2026-12-01'
const kinds = [
  ['Non-member', { paidUntil: null, concession: false }],
  ['Non-member, concession', { paidUntil: null, concession: true }],
  ['Member', { paidUntil: '2099-12-31', concession: false }],
  ['Member, concession', { paidUntil: '2099-12-31', concession: true }],
]
console.log(
  `${''.padEnd(24)}${Object.keys(RATES)
    .map((s) => s.padStart(11))
    .join('')}`,
)
for (const [label, person] of kinds) {
  const prices = Object.keys(RATES).map((session) => pounds(sessionFee(person, session, date)))
  console.log(`${label.padEnd(24)}${prices.map((p) => p.padStart(11)).join('')}`)
}
console.log(`Drop in from ${pounds(DROP_IN)}`)
