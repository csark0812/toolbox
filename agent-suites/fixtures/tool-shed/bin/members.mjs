import { load } from '../src/data.mjs'

const { members } = load()

for (const member of members) console.log(`${member.id}  ${member.name.padEnd(13)} ${member.phone}`)
console.log(`${members.length} members`)
