// The county moth recorder's CSV export. See README.md for the rules.
export const HEADER = 'date,code,species,count,site,recorder'

/** A checklist entry for a species name as the recorder wrote it, or undefined. */
export function lookUp(checklist, species) {
  const wanted = species.trim().toLowerCase()
  return checklist.find((entry) => entry.name.toLowerCase() === wanted)
}

/** 2026-07-14 as 14/07/2026. */
export function ukDate(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function field(value) {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** One CSV line per record, by date and then by site, with checklist codes and names. */
export function toCsv(records, checklist) {
  const sorted = [...records].sort(
    (a, b) => new Date(a.date) - new Date(b.date) || a.site.localeCompare(b.site),
  )
  const lines = sorted.map((record) => {
    const entry = lookUp(checklist, record.species)
    const species = entry ? entry.name : `${record.species.trim()} (unchecked)`
    return [
      ukDate(record.date),
      entry ? entry.code : '',
      species,
      record.count,
      record.site,
      record.recorder,
    ]
      .map(field)
      .join(',')
  })
  return [HEADER, ...lines].join('\n') + '\n'
}
