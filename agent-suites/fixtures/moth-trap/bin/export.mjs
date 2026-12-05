import { readFileSync } from 'node:fs'
import { stdout } from 'node:process'
import { toCsv } from '../src/export.mjs'

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'))
stdout.write(toCsv(read('records.json'), read('checklist.json')))
