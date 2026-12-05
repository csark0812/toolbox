const DAY = 86400000

// Whole days from one YYYY-MM-DD date to another.
export function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / DAY
}
