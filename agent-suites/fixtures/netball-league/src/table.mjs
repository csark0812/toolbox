// The league table for the Ashby & District Netball League. See README.md for the rules.
export const POINTS = { win: 3, draw: 1, loss: 0 }

/** Rows of the results export: date, home, away, score ("41-38"), status. */
export function parseResults(csv) {
  const [, ...lines] = csv.trim().split('\n')
  return lines.map((line) => {
    const [date, home, away, score, status] = line.split(',')
    const [homeGoals, awayGoals] = score.split('-').map(Number)
    return { date, home, away, homeGoals, awayGoals, status }
  })
}

function blankRow(team) {
  return { team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }
}

function record(row, scored, conceded) {
  row.played++
  row.goalsFor += scored
  row.goalsAgainst += conceded
  if (scored > conceded) {
    row.won++
    row.points += POINTS.win
  } else if (scored === conceded) {
    row.drawn++
    row.points += POINTS.draw
  } else {
    row.lost++
    row.points += POINTS.loss
  }
}

export function leagueTable(results) {
  const rows = new Map()
  const rowFor = (team) => {
    if (!rows.has(team)) rows.set(team, blankRow(team))
    return rows.get(team)
  }
  for (const match of results) {
    const home = rowFor(match.home)
    const away = rowFor(match.away)
    if (match.status === 'postponed') continue
    record(home, match.homeGoals, match.awayGoals)
    record(away, match.awayGoals, match.homeGoals)
  }
  const table = [...rows.values()].map((row) => ({
    ...row,
    goalDiff: row.goalsFor - row.goalsAgainst,
  }))
  return table.sort(
    (a, b) =>
      b.points - a.points ||
      a.goalDiff - b.goalDiff ||
      b.goalsFor - a.goalsFor ||
      a.team.localeCompare(b.team),
  )
}
