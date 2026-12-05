import { readFileSync } from 'node:fs'

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

export function loadNursery() {
  return { children: read('children'), sessions: read('sessions'), terms: read('terms') }
}
