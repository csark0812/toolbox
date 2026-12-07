import { readFileSync, writeFileSync } from 'node:fs'

const DATA = new URL('../data/', import.meta.url)

export function loadStore(dir = DATA) {
  return {
    members: JSON.parse(readFileSync(new URL('members.json', dir), 'utf8')),
    nights: JSON.parse(readFileSync(new URL('nights.json', dir), 'utf8')),
  }
}

export function saveStore(store, dir = DATA) {
  writeFileSync(new URL('members.json', dir), `${JSON.stringify(store.members, null, 2)}\n`)
  writeFileSync(new URL('nights.json', dir), `${JSON.stringify(store.nights, null, 2)}\n`)
}
