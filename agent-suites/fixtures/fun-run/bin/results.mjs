import { readFileSync } from 'node:fs'
import { CATEGORIES, formatTime, parseRunners, results } from '../src/results.mjs'

const csv = readFileSync(new URL('../data/runners.csv', import.meta.url), 'utf8')
const rows = results(parseRunners(csv))
rows.forEach((row, i) => {
  const place = String(i + 1).padStart(3)
  const time = formatTime(row.net).padStart(8)
  console.log(
    `${place}  ${String(row.bib).padStart(3)}  ${row.name.padEnd(18)}${time}  ${row.category}`,
  )
})
console.log('')
for (const { name } of [...CATEGORIES].reverse()) {
  const winner = rows.find((row) => row.category === name)
  console.log(`${name.padEnd(7)} ${winner ? `${winner.name} ${formatTime(winner.net)}` : '-'}`)
}
