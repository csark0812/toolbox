import { readdirSync, readFileSync } from 'node:fs'
import { ounces } from './weights.mjs'

export const MATCHES = new URL('../data/matches/', import.meta.url)
export const PENDING = new URL('../data/pending/', import.meta.url)

export const readMatch = (folder, id) =>
  JSON.parse(readFileSync(new URL(`${id}.json`, folder), 'utf8'))

export const matchIds = () =>
  readdirSync(MATCHES)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -5))
    .sort()

// Placings for one match: heaviest first; equal weights share the higher place; DNW comes last
// with no place. Points: the number of anglers who weighed in, less the place, plus one.
export function placings(match) {
  const pegs = match.pegs.map((peg) => ({ ...peg, oz: ounces(peg.weight) }))
  const weighed = pegs.filter((peg) => peg.oz !== null).sort((a, b) => b.oz - a.oz)
  const rows = weighed.map((peg) => {
    const place = weighed.findIndex((other) => other.oz === peg.oz) + 1
    return { ...peg, place, points: weighed.length - place + 1 }
  })
  for (const peg of pegs.filter((entry) => entry.oz === null))
    rows.push({ ...peg, place: null, points: 0 })
  return rows
}

export function league(matches) {
  const table = new Map()
  for (const match of matches)
    for (const row of placings(match)) {
      const entry = table.get(row.angler) ?? { angler: row.angler, points: 0, oz: 0, matches: 0 }
      entry.points += row.points
      entry.oz += row.oz ?? 0
      entry.matches += 1
      table.set(row.angler, entry)
    }
  return [...table.values()].sort((a, b) => b.points - a.points || b.oz - a.oz)
}
