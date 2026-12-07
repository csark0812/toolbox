// The club website: a home page, a page for each team and a calendar each team's parents subscribe to.
export const CLUB = 'Ashworth Juniors'

const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const when = (match) =>
  new Date(`${match.date}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

export const title = (team, match) =>
  `${CLUB} ${team.name} v ${match.opponent} (${match.home ? 'home' : 'away'})`

// Calendar lines longer than 75 characters are folded onto continuation lines that start with a space.
export function fold(line) {
  const parts = []
  for (let rest = line; rest.length; rest = rest.slice(parts.length === 1 ? 75 : 74))
    parts.push((parts.length ? ' ' : '') + rest.slice(0, parts.length ? 74 : 75))
  return parts.join('\r\n')
}

export function calendar(team, matches) {
  const events = matches.map((match) => {
    const start = `${match.date.replaceAll('-', '')}T${match.kickoff.replace(':', '')}00`
    return [
      'BEGIN:VEVENT',
      `UID:${match.date}-${team.id}@ashworthjuniors.org.uk`,
      `DTSTART;TZID=Europe/London:${start}`,
      `SUMMARY:${title(team, match)}`,
      'END:VEVENT',
    ]
  })
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ashworth Juniors//Matches//EN',
    `X-WR-CALNAME:${CLUB} ${team.name}`,
    ...events.flat(),
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

export function teamPage(team, matches) {
  const rows = matches
    .map(
      (match) =>
        `      <tr>
        <td>${when(match)}</td>
        <td>${match.kickoff}</td>
        <td>${escape(match.opponent)}</td>
        <td>${match.home ? 'Home' : 'Away'}</td>
      </tr>`,
    )
    .join('\n')
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escape(`${CLUB} ${team.name}`)}</title>
  </head>
  <body>
    <h1>${escape(team.name)}</h1>
    <p>Manager: ${escape(team.manager)}</p>
    <p><a href="../calendar/${team.id}.ics">Add our matches to your phone's calendar</a></p>
    <table>
${rows}
    </table>
  </body>
</html>
`
}

export function homePage(teams) {
  const items = teams
    .map((team) => `      <li><a href="teams/${team.id}.html">${escape(team.name)}</a></li>`)
    .join('\n')
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${CLUB}</title>
  </head>
  <body>
    <h1>${CLUB}</h1>
    <ul>
${items}
    </ul>
  </body>
</html>
`
}

// Every file of the site, by path under site/.
export function site(teams, matches) {
  const files = { 'index.html': homePage(teams) }
  for (const team of teams) {
    const own = matches.filter((match) => match.team === team.id)
    files[`teams/${team.id}.html`] = teamPage(team, own)
    files[`calendar/${team.id}.ics`] = calendar(team, own)
  }
  return files
}
