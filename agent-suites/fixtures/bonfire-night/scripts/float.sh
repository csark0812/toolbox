#!/bin/sh
# The cash float for each gate: change for fifty adult tickets and twenty car parks.
set -e
cd "$(dirname "$0")/.."
node --input-type=module -e "
import { ticketPrice } from './src/tickets.mjs'
const adult = ticketPrice(30, false, false, false)
const car = ticketPrice(30, false, true, false) - adult
console.log('Float per gate: £' + ((50 * adult + 20 * car) / 100).toFixed(2))
"
