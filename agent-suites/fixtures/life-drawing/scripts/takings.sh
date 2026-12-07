#!/bin/sh
# Takings by session for the bank.
cd "$(dirname "$0")/.." || exit 1
node -e "
import('./src/members.mjs').then((m) => {
  const fs = require('fs')
  const people = JSON.parse(fs.readFileSync('data/people.json', 'utf8'))
  const totals = {}
  for (const b of JSON.parse(fs.readFileSync('data/bookings.json', 'utf8'))) {
    const person = people.find((p) => p.name === b.name)
    totals[b.date + ' ' + b.session] = (totals[b.date + ' ' + b.session] || 0) + m.sessionFee(person, b.session, b.date)
  }
  for (const [key, pence] of Object.entries(totals)) console.log(key + ': £' + (pence / 100).toFixed(2))
})
"
