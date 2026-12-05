import { readFileSync } from 'node:fs'

export function loadEntries(path = 'data/entries.json') {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function entryLine(entry) {
  const count = entry.classes.length
  return `${entry.ref}  ${entry.owner}  ${entry.dog}  ${count} ${count === 1 ? 'class' : 'classes'}`
}
