import { readFileSync } from 'node:fs'

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

export const load = () => ({
  songs: read('songs'),
  members: read('members'),
  sessions: read('sessions'),
  rates: read('rates'),
})
