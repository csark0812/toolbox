// Move a match the steward has checked from data/pending/ into the results.
import { existsSync, renameSync } from 'node:fs'
import { MATCHES, PENDING, placings, readMatch } from '../src/matches.mjs'

const id = process.argv[2]
if (!id || !existsSync(new URL(`${id}.json`, PENDING))) {
  console.error('Usage: npm run confirm -- <match in data/pending>')
  process.exit(2)
}
placings(readMatch(PENDING, id))
renameSync(new URL(`${id}.json`, PENDING), new URL(`${id}.json`, MATCHES))
console.log(`Confirmed ${id}`)
