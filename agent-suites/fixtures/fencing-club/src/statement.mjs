import { readFileSync } from 'node:fs'
import { pounds } from './money.mjs'

export const NIGHT_PENCE = 600

export function loadMembers(path = new URL('../data/members.json', import.meta.url)) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

/** One line of the monthly statements: the member, their club nights and what they owe. */
export function statementLine(member) {
  const nights = member.sessions.length
  const fees = nights * NIGHT_PENCE
  return `${member.name}: ${nights} ${nights === 1 ? 'night' : 'nights'} ${pounds(fees)}`
}
