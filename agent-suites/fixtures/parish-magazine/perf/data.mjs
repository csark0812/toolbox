// Ten years of the magazine and the names list, generated the same way every time.
const WORDS = (
  'the a and of to in for on at with by from church hall village fete coffee morning choir ' +
  'harvest supper bells flowers rota thanks everyone who helped raised pounds towards roof ' +
  'appeal service evening sunday parish council meeting school children walk garden show ' +
  'jumble sale tombola cakes raffle prize winners rector warden news births weddings funerals'
).split(' ')
const FIRST = ['Mary', 'John', 'Ann', 'Anne', 'Peter', 'Siân', 'Rhys', 'Joan', 'Tom', 'Grace']
FIRST.push('Dai', 'Elin', 'Gareth', 'Megan', 'Owen', 'Bethan', 'Huw', 'Nia', 'Alun', 'Ceri')
const LAST = ['Price', 'Jones', 'Ellis', "O'Neill", 'Lloyd-Jones', 'Bevan', 'Hughes', 'Wynne']
LAST.push('Morgan', 'Powell', 'Pugh', 'Rees', 'Vaughan', 'Watkins', 'Probert', 'Jenkins')

export function makeArchive() {
  let seed = 19660402
  const next = () => (seed = (seed * 48271) % 2147483647)
  const pick = (list) => list[next() % list.length]
  const names = []
  for (const last of LAST) for (const first of FIRST) names.push(`${first} ${last}`)
  names.push(...LAST, 'Revd. Hughes', 'Mrs Bevan', 'St Mary', 'W.I.', 'Mothers’ Union')
  const extra = ['Ellison', 'Ann-Marie', 'Pricey', 'JONES', 'ellis', 'Joanna', 'Thomas']
  const issues = []
  for (let year = 2016; year <= 2025; year++) {
    for (let month = 1; month <= 12; month++) {
      const pages = []
      for (let p = 0; p < 16; p++) {
        const words = []
        for (let w = 0; w < 260; w++) {
          const roll = next() % 40
          if (roll === 0) words.push(pick(names))
          else if (roll === 1) words.push(`${pick(FIRST)}\n${pick(LAST)}`)
          else if (roll === 2) words.push(`${pick(LAST)}'s`)
          else if (roll === 3) words.push(pick(extra))
          else words.push(pick(WORDS) + (next() % 12 === 0 ? '.' : ''))
        }
        pages.push(words.join(' '))
      }
      issues.push({ issue: `${year}-${String(month).padStart(2, '0')}`, pages })
    }
  }
  return { issues, names }
}
