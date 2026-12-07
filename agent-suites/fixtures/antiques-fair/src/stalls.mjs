import { readFileSync } from 'node:fs'
import { pounds } from './money.mjs'

export const TABLE_PENCE = 2500

export function loadStalls(path = new URL('../data/stalls.json', import.meta.url)) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

const tablesLabel = (count) => `${count} ${count === 1 ? 'table' : 'tables'}`

/** One line of the stall sheet: the stall, its tables and what they cost. */
export function stallLine(stall) {
  const tables = stall.tables * TABLE_PENCE
  return `${stall.name}: ${tablesLabel(stall.tables)} ${pounds(tables)}`
}
