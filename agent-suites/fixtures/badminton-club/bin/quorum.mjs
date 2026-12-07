import { canVote, quorumFor } from '../src/agm.mjs'
import { agm, members } from '../src/data.mjs'

const { date, signedIn } = agm()
const all = members()
const voters = all.filter((member) => canVote(member, date))
const quorum = quorumFor(voters.length)
const present = signedIn.filter((name) => voters.some((member) => member.name === name))
for (const name of signedIn)
  console.log(`${name.padEnd(18)} ${present.includes(name) ? 'can vote' : 'cannot vote'}`)
console.log(
  `${present.length} of ${signedIn.length} signed in can vote; quorum is ${quorum} of ${voters.length}: ${present.length >= quorum ? 'quorate' : 'NOT quorate'}`,
)
