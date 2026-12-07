// Assigns swarm reports to collectors. See README.md for the rules.
export const EARTH_KM = 6371
const rad = (degrees) => (degrees * Math.PI) / 180

/** Straight-line distance over the earth between two `{ lat, lon }` points, in km. */
export function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h))
}

/** One row per report: `{ report, collector, km }`, in the order the reports came in. */
export function assignSwarms(reports, collectors) {
  const taken = new Map()
  const key = (collector, day) => `${collector.id} ${day}`
  return reports.map((report) => {
    const nearest = [...collectors].sort((a, b) => distanceKm(report, a) - distanceKm(report, b))
    for (const collector of nearest) {
      const km = distanceKm(report, collector)
      const count = taken.get(key(collector, report.day)) ?? 0
      if (km <= collector.range && count < collector.perDay) {
        taken.set(key(collector, report.day), count + 1)
        return { report: report.id, collector: collector.id, km: Math.round(km * 10) / 10 }
      }
    }
    return { report: report.id, collector: 'unassigned', km: null }
  })
}
