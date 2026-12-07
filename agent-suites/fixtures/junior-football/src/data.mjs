import { readFileSync } from 'node:fs'

const path = (name) => new URL(`../data/${name}`, import.meta.url)

export const loadTeams = () => JSON.parse(readFileSync(path('teams.json'), 'utf8'))
export const loadMatches = () => JSON.parse(readFileSync(path('matches.json'), 'utf8'))

export function loadKitOrders() {
  const [, ...rows] = readFileSync(path('kit-orders.csv'), 'utf8').trim().split('\n')
  return rows.map((row) => {
    const [order, child, team, item, size] = row.split(',')
    return { order, child, team, item, size }
  })
}
