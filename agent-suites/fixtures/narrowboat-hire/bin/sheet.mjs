import { loadReturns, sheetLine } from '../src/sheet.mjs'

for (const entry of loadReturns()) console.log(sheetLine(entry))
