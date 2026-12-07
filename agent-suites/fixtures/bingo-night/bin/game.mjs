import { readFileSync } from 'node:fs'
import { winners } from '../src/winners.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'))
const result = winners(read('tickets.json'), read('calls.json'))
const NAMES = { oneLine: 'One line', twoLines: 'Two lines', fullHouse: 'Full house' }
for (const [prize, name] of Object.entries(NAMES)) {
  const won = result[prize]
  console.log(
    won
      ? `${name.padEnd(11)} call ${String(won.call).padStart(2)} (number ${won.number}): ${won.tickets.join(', ')}`
      : `${name.padEnd(11)} not won`,
  )
}
