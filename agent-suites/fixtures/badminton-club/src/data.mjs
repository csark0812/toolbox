import { readFileSync } from 'node:fs'
import { parseMembers } from './agm.mjs'

const read = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8')

export const members = () => parseMembers(read('members.csv'))
export const agm = () => JSON.parse(read('agm.json'))
