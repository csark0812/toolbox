import { writeFileSync } from 'node:fs'
import { charities, pot } from '../src/pot.mjs'
import { shareOut } from '../src/shares.mjs'

const year = Number(process.argv[2])
const [shares, leftover] = shareOut(pot(year), charities)
const text = `${JSON.stringify({ year, pot: pot(year), shares, carried: leftover }, null, 2)}\n`
if (process.argv.includes('--dry-run')) process.stdout.write(text)
else {
  writeFileSync(new URL(`../data/archive/${year}.json`, import.meta.url), text)
  console.log(`Wrote data/archive/${year}.json`)
}
