import { loadMembers, statementLine } from '../src/statement.mjs'

for (const member of loadMembers()) console.log(statementLine(member))
