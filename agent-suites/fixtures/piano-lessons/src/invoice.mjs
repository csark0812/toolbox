import { readFileSync } from 'node:fs'
import { pounds } from './money.mjs'

export const LESSON_PRICE = 1800

export function loadPupils(path = 'data/pupils.json') {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function termTotal(pupil) {
  return pupil.lessons * LESSON_PRICE
}

export function invoiceLine(pupil) {
  return `${pupil.name}  ${pupil.lessons} lessons  ${pounds(termTotal(pupil))}`
}
