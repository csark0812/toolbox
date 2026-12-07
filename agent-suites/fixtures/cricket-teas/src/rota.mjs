// The teas rota. See README.md for how turns work.

/** One entry per home match: `{ date, opponent, family }`. */
export function teasRota(families, fixtures) {
  const rota = []
  let turn = 0
  for (const match of fixtures) {
    if (match.venue === 'home') {
      let offset = 0
      while (offset < families.length) {
        const family = families[(turn + offset) % families.length]
        if (!family.cannot.includes(match.date)) break
        offset++
      }
      const family = families[(turn + offset) % families.length]
      rota.push({ date: match.date, opponent: match.opponent, family: family.name })
    }
    turn++
  }
  return rota
}

/** How many teas each family does, in list order. */
export function teasCount(families, rota) {
  return families.map(({ name }) => ({
    name,
    teas: rota.filter((entry) => entry.family === name).length,
  }))
}
