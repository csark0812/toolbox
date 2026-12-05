import { readFileSync } from 'node:fs'
import { inDateOrder, programmeLine } from '../src/programme.mjs'

const walks = JSON.parse(readFileSync(new URL('../data/walks.json', import.meta.url), 'utf8'))

for (const walk of inDateOrder(walks)) console.log(programmeLine(walk))
