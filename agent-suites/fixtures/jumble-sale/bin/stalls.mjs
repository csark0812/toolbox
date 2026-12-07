import { readFileSync } from 'node:fs'

const stalls = JSON.parse(readFileSync(new URL('../data/stalls.json', import.meta.url), 'utf8'))
for (const stall of stalls) console.log(`${stall.name.padEnd(12)} ${stall.helpers.join(', ')}`)
