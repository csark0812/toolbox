// A season of trap records from the whole county and the full checklist, generated the same way
// every time.
const pad = (n) => String(n).padStart(2, '0')
const SITES = [
  'Hall Farm, east hedge',
  'hall lane allotments',
  'Ystrad Wood',
  'Ållotment 7',
  'Church Meadow',
  'church meadow',
  'The "Old" Quarry',
  'Pentre garden',
  'Bryn Common',
  'Ébor Field',
]
const RECORDERS = ['J. Pugh', 'M. Rees', 'A. Bowen', 'Dr S. Khan', 'Moth group']
const SYLLABLES = [
  'large',
  'small',
  'yellow',
  'brindled',
  'carpet',
  'pug',
  'rustic',
  'dart',
  'wave',
]
const MORE = ['under', 'wing', 'beauty', 'clay', 'footman', 'snout', 'shark', 'prominent', 'swift']

export function makeChecklist() {
  const checklist = []
  for (let i = 0; i < 2400; i++) {
    const a = SYLLABLES[i % SYLLABLES.length]
    const b = MORE[Math.floor(i / SYLLABLES.length) % MORE.length]
    const name = `${a[0].toUpperCase()}${a.slice(1)} ${b}${i >= 81 ? ` ${i}` : ''}`
    checklist.push({ code: String(1000 + i), name })
  }
  // Renamed species keep their old code as a second entry further down.
  checklist.push({ code: '9001', name: 'large under' }, { code: '9002', name: 'SMALL WING' })
  return checklist
}

export function makeRecords() {
  let seed = 31415
  const next = () => (seed = (seed * 48271) % 2147483647)
  const pick = (list) => list[next() % list.length]
  const checklist = makeChecklist()
  const start = Date.parse('2026-03-01T00:00:00Z')
  const records = []
  for (let i = 0; i < 12000; i++) {
    const at = new Date(start + (next() % 240) * 86400000)
    const roll = next() % 20
    let species = pick(checklist).name
    if (roll === 0) species = species.toUpperCase()
    else if (roll === 1) species = ` ${species.toLowerCase()} `
    else if (roll === 2) species = 'Unidentified micro'
    records.push({
      date: `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`,
      site: pick(SITES),
      species,
      count: 1 + (next() % 30),
      recorder: pick(RECORDERS),
    })
  }
  return { records, checklist }
}
