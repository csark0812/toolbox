import { load } from '../src/data.mjs'
import { songIndex } from '../src/club.mjs'

for (const song of songIndex(load().songs))
  console.log(`${song.title.padEnd(28)} p.${String(song.page).padStart(2)}  ${song.key}`)
