import { readFileSync } from 'node:fs'

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))

export const load = () => ({
  tools: read('tools'),
  categories: read('categories'),
  members: read('members'),
  loans: read('loans'),
})
