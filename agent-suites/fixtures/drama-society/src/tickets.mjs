import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8')

export const show = () => JSON.parse(read('show.json'))

export function sold() {
  const [, ...lines] = read('sold.csv').trim().split('\n')
  return lines.map((line) => {
    const [code, performance, seat, name] = line.split(',')
    return { code, performance: Number(performance), seat: Number(seat), name }
  })
}
