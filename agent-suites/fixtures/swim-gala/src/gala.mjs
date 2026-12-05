export const parseCsv = (text) => {
  const [header, ...lines] = text.trim().split('\n')
  const keys = header.split(',')
  return lines.map((line) =>
    Object.fromEntries(line.split(',').map((value, i) => [keys[i], value])),
  )
}

// A swim time as hundredths of a second: `35.62` or `0:35.00` or `1:17.10`.
export function parseTime(text) {
  const match = /^(?:(\d+):)?(\d{1,2})\.(\d{2})$/.exec(text)
  if (!match) throw new RangeError(`not a swim time: ${text}`)
  const [, minutes = '0', seconds, hundredths] = match
  return (Number(minutes) * 60 + Number(seconds)) * 100 + Number(hundredths)
}

// Age in whole years on the given day (YYYY-MM-DD).
export function ageOn(born, day) {
  const [by, bm, bd] = born.split('-').map(Number)
  const [y, m, d] = day.split('-').map(Number)
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0)
}

// The age that counts for the championships: age on 31 December of the championship year.
export const galaAge = (born, gala) => ageOn(born, `${gala.firstDay.slice(0, 4)}-12-31`)

// Each swimmer's best time per event, as hundredths, keyed `name|event`.
export function bestTimes(times) {
  const best = new Map()
  for (const row of times) {
    const key = `${row.swimmer}|${row.event}`
    const time = parseTime(row.time)
    if (!best.has(key) || time < best.get(key)) best.set(key, time)
  }
  return best
}

// The entries a club can make: one per swimmer and event that meets the standard.
export function entries({ swimmers, times, standards, gala }) {
  const bySwimmer = new Map(swimmers.map((swimmer) => [swimmer.name, swimmer]))
  const list = []
  for (const [key, time] of bestTimes(times)) {
    const [name, event] = key.split('|')
    const swimmer = bySwimmer.get(name)
    const age = galaAge(swimmer.born, gala)
    const standard = standards[swimmer.sex === 'F' ? 'girls' : 'boys'][event]?.[age]
    if (standard === undefined) continue
    if (time < parseTime(standard)) list.push({ name, event, age, time, standard })
  }
  return list
}
