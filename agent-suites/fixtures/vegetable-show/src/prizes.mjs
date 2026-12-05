export const parseCsv = (text) => {
  const [header, ...lines] = text.trim().split('\n')
  const keys = header.split(',')
  return lines.map((line) =>
    Object.fromEntries(line.split(',').map((value, i) => [keys[i], value.trim()])),
  )
}

const OPEN_PENCE = { 1: 300, 2: 200, 3: 100 }

// Prize money in pence for one exhibit's place in a class of the given section.
export function prizePence(place, section) {
  const pence = OPEN_PENCE[parseInt(place, 10)] ?? 0
  return section === 'junior' ? pence / 2 : pence
}

// What each exhibitor is owed, in pence, keyed by name.
export function owed(results, classes) {
  const sections = new Map(classes.map((row) => [row.class, row.section]))
  const totals = new Map()
  for (const row of results) {
    const pence = prizePence(row.place, sections.get(row.class))
    if (pence) totals.set(row.exhibitor, (totals.get(row.exhibitor) ?? 0) + pence)
  }
  return totals
}

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
