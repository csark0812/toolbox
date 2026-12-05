import { entryLine, loadEntries } from '../src/entries.mjs'

for (const entry of loadEntries()) console.log(entryLine(entry))
