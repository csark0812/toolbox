import { load } from '../src/data.mjs'

for (const member of load().members)
  console.log(`${member.id}  ${member.name}${member.concession ? '  (concession)' : ''}`)
