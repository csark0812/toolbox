import { canVote, quorumFor } from '../src/agm.mjs'
import { agm, members } from '../src/data.mjs'

const { date } = agm()
const voters = members().filter((member) => canVote(member, date))
for (const member of voters) console.log(member.name)
console.log(`${voters.length} members can vote on ${date}; quorum ${quorumFor(voters.length)}`)
