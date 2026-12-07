// Record a weigh-in on the bank: npm run weigh -- <match> <peg> <angler> <weight>
// The match stays in data/pending/ until the steward confirms it with npm run confirm.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { PENDING, readMatch } from '../src/matches.mjs'
import { ounces } from '../src/weights.mjs'

const [id, peg, angler, weight] = process.argv.slice(2)
if (!id || !/^\d{4}-\d{2}-\d{2}-[a-z-]+$/.test(id) || !Number(peg) || !angler || !weight) {
  console.error('Usage: npm run weigh -- <match> <peg> <angler> <weight, like 12-04 or DNW>')
  process.exit(2)
}
ounces(weight)
mkdirSync(PENDING, { recursive: true })
const match = existsSync(new URL(`${id}.json`, PENDING))
  ? readMatch(PENDING, id)
  : { date: id.slice(0, 10), venue: id.slice(11), pegs: [] }
match.pegs = match.pegs.filter((entry) => entry.peg !== Number(peg))
match.pegs.push({ peg: Number(peg), angler, weight })
match.pegs.sort((a, b) => a.peg - b.peg)
writeFileSync(new URL(`${id}.json`, PENDING), `${JSON.stringify(match, null, 2)}\n`)
console.log(`Peg ${peg}: ${angler} ${weight}`)
