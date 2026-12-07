import { readFileSync } from 'node:fs'
import { pounds } from './money.mjs'

export const METRE_PENCE = 1400

export function loadLifts(path = new URL('../data/lifts.json', import.meta.url)) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

/** The lift charge: £14.00 a metre on the length to the tenth, so no floating-point pence. */
export const liftCharge = (lift) => (Math.round(lift.lengthMetres * 10) * METRE_PENCE) / 10

/** One line of the crane-day sheet: the boat, its length, the day and what the lift costs. */
export function liftLine(lift) {
  const charge = liftCharge(lift)
  return `${lift.boat} ${lift.lengthMetres.toFixed(1)} m on ${lift.date}: lift ${pounds(charge)}`
}
