import { readFileSync, writeFileSync } from 'node:fs'

const destinations = JSON.parse(
  readFileSync(new URL('../data/destinations.json', import.meta.url), 'utf8'),
)

// The public page: the template with the timetable filled in.
export function buildPage(template) {
  const rows = destinations
    .map((d) => `      <li>${d.days.join(' and ')}: ${d.name}. ${d.note}.</li>`)
    .join('\n')
  return template.replace(/^ *<!-- timetable -->$/m, rows)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const template = readFileSync(new URL('../web/index.template.html', import.meta.url), 'utf8')
  writeFileSync(new URL('../web/index.html', import.meta.url), buildPage(template))
}
