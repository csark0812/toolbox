export const TEAMS = ['Anchor', 'Bell', 'Crown', 'Plough', 'Red Lion', 'Ship']

const blank = () => ({
  played: 0,
  won: 0,
  drawn: 0,
  lost: 0,
  legsFor: 0,
  legsAgainst: 0,
  points: 0,
})

// The league table from a list of match results, top team first.
export function leagueTable(results) {
  const rows = new Map(TEAMS.map((team) => [team, blank()]))
  for (const match of results) {
    if (match.status === 'abandoned') continue
    const home = rows.get(match.home)
    const away = rows.get(match.away)
    home.played++
    away.played++
    home.legsFor += Number(match.homeLegs)
    home.legsAgainst += Number(match.awayLegs)
    away.legsFor += Number(match.awayLegs)
    away.legsAgainst += Number(match.homeLegs)
    if (match.homeLegs > match.awayLegs) {
      home.won++
      away.lost++
      home.points += 2
    } else if (match.homeLegs < match.awayLegs) {
      away.won++
      home.lost++
      away.points += 2
    } else {
      home.drawn++
      away.drawn++
      home.points++
      away.points++
    }
  }
  const difference = (row) => row.legsFor - row.legsAgainst
  return [...rows]
    .map(([team, row]) => ({ team, ...row }))
    .sort((a, b) => b.points - a.points || difference(b) - difference(a) || b.legsFor - a.legsFor)
}
