import { liftLine, loadLifts } from '../src/lifts.mjs'

for (const lift of loadLifts()) console.log(liftLine(lift))
