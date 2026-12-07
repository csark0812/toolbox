import { readdirSync, readFileSync } from 'node:fs'
import { pounds, raceResult } from '../src/race.mjs'

const read = (path) => JSON.parse(readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8'))
const races = readdirSync(new URL('../data/races/', import.meta.url)).map((name) =>
  name.slice(0, -5),
)
const id = process.argv[2] ?? races.sort().at(-1)
const race = read(`races/${id}.json`)
console.log(`${race.racepoint}, liberated ${race.liberated.replace('T', ' ')}`)
for (const row of raceResult(race, read('lofts.json')))
  console.log(
    `${String(row.place).padStart(2)}  ${row.member.padEnd(13)} ${row.ring}  ${row.clocked}  ${row.velocity.toFixed(2)} ypm${row.prizePence ? `  ${pounds(row.prizePence)}` : ''}`,
  )
