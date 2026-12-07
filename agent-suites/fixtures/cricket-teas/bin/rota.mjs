import { readFileSync } from 'node:fs'
import { teasCount, teasRota } from '../src/rota.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const families = read('families.json')
const rota = teasRota(families, read('fixtures.json'))
const day = (date) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
for (const entry of rota) {
  console.log(`${day(entry.date).padEnd(12)}v ${entry.opponent.padEnd(18)}${entry.family}`)
}
console.log(
  `Teas this season: ${teasCount(families, rota)
    .map(({ name, teas }) => `${name} ${teas}`)
    .join(', ')}`,
)
