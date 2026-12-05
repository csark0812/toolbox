// The price board for the gate, one line per entry in config/presets.json.
import { readFileSync } from 'node:fs'
import { ticketPrice } from '../src/tickets.mjs'

const presets = JSON.parse(readFileSync(new URL('../config/presets.json', import.meta.url), 'utf8'))
for (const [label, args] of Object.entries(presets)) {
  const pence = ticketPrice.apply(null, args)
  console.log(`${label.padEnd(26, '.')} ${pence === 0 ? 'free' : `£${(pence / 100).toFixed(2)}`}`)
}
