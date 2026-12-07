#!/bin/sh
# CSV of late charges for the club accounts spreadsheet. Usage: sh scripts/treasurer.sh YYYY-MM-DD
cd "$(dirname "$0")/.." || exit 1
node -e "
import('./src/loans.mjs').then((m) => {
  const all = JSON.parse(require('fs').readFileSync('data/loans.json', 'utf8'))
  console.log('member,instrument,returned,fine')
  for (const loan of all) {
    const pence = m.fine(loan, '$1')
    if (pence > 0) console.log([loan.member, loan.instrument, loan.returned ?? '', (pence / 100).toFixed(2)].join(','))
  }
})
"
