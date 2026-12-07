// This year's pot: the collections plus what was carried over from last year's archive.
import { existsSync, readFileSync } from 'node:fs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

export const charities = read('../config/charities.json')
export const collections = read('../data/collections.json')

export function carriedFrom(year) {
  const file = new URL(`../data/archive/${year}.json`, import.meta.url)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).carried : 0
}

export const collected = collections.reduce((sum, night) => sum + night.pence, 0)
export const pot = (year) => collected + carriedFrom(year - 1)
