#!/bin/sh
# The paying-in summary for the bank: one cheque per charity.
cd "$(dirname "$0")/.." || exit 1
node --input-type=module -e "
import { charities, pot } from './src/pot.mjs'
import { pounds, shareOut } from './src/shares.mjs'
const [shares, kept] = shareOut(pot(2026), charities)
for (const s of shares) console.log('Cheque to ' + s.charity + ': ' + pounds(s.pence))
console.log('Kept in the account: ' + pounds(kept))
"
