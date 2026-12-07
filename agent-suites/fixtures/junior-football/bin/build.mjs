import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { loadMatches, loadTeams } from '../src/data.mjs'
import { site } from '../src/site.mjs'

for (const [path, text] of Object.entries(site(loadTeams(), loadMatches()))) {
  const file = new URL(`../site/${path}`, import.meta.url)
  mkdirSync(dirname(file.pathname), { recursive: true })
  writeFileSync(file, text)
  console.log(`site/${path}`)
}
