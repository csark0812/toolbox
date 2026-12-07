import { loadStalls, stallLine } from '../src/stalls.mjs'

for (const stall of loadStalls()) console.log(stallLine(stall))
