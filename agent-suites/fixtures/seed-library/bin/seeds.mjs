import { readFileSync } from 'node:fs'
import { catalogueLines } from '../src/catalogue.mjs'

const seeds = JSON.parse(readFileSync(new URL('../data/seeds.json', import.meta.url), 'utf8'))

for (const line of catalogueLines(seeds)) console.log(line)
