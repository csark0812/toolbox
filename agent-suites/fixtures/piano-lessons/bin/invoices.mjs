import { invoiceLine, loadPupils } from '../src/invoice.mjs'

for (const pupil of loadPupils()) console.log(invoiceLine(pupil))
