import { readFileSync } from 'node:fs'

export function loadReturns(path = 'data/returns.json') {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function sheetLine(entry) {
  return `${entry.ref}  ${entry.boat}  ${entry.hirer}`
}
