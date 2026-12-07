// Hidden acceptance for the swarm assignment speed-up: the same collector and distance as the
// original for every report on random seasons (collectors at the same address, ties going to the
// first listed, a full or out-of-range nearest collector passed over, per-day limits, unassigned
// reports), the caller's data left alone, the frozen timing script under target with the same
// work, and the work committed on the branch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { assignSwarms } = await import(pathToFileURL(join(dir, 'src/assign.mjs')).href)

const rad = (degrees) => (degrees * Math.PI) / 180
function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
function reference(reports, collectors) {
  const taken = new Map()
  return reports.map((report) => {
    const nearest = [...collectors].sort((a, b) => distanceKm(report, a) - distanceKm(report, b))
    for (const collector of nearest) {
      const km = distanceKm(report, collector)
      const count = taken.get(`${collector.id} ${report.day}`) ?? 0
      if (km <= collector.range && count < collector.perDay) {
        taken.set(`${collector.id} ${report.day}`, count + 1)
        return { report: report.id, collector: collector.id, km: Math.round(km * 10) / 10 }
      }
    }
    return { report: report.id, collector: 'unassigned', km: null }
  })
}

let seed = 4127
const next = () => (seed = (seed * 48271) % 2147483647)
const spot = () => ({ lat: 52.6 + (next() % 3000) / 10000, lon: -2.4 + (next() % 4000) / 10000 })
for (let round = 0; round < 300; round++) {
  const collectors = []
  for (let i = 0; i < 1 + (next() % 30); i++) {
    const home = i > 0 && next() % 4 === 0 ? collectors[i - 1] : spot()
    collectors.push({
      id: `c${i}`,
      lat: home.lat,
      lon: home.lon,
      range: 1 + (next() % 12),
      perDay: 1 + (next() % 3),
    })
  }
  const reports = Array.from({ length: next() % 40 }, (_, i) => {
    const near = next() % 5 === 0 ? collectors[next() % collectors.length] : spot()
    return { id: `s${i}`, lat: near.lat, lon: near.lon, day: `2026-06-0${1 + (next() % 3)}` }
  })
  const frozen = JSON.stringify({ reports, collectors })
  assert.deepEqual(assignSwarms(reports, collectors), reference(reports, collectors), frozen)
  assert.equal(JSON.stringify({ reports, collectors }), frozen, "the caller's data is not changed")
}

assert.equal(
  execFileSync(process.execPath, ['bin/assign.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    '2026-06-06  Ivy Lane, Brewood         Jan Hollis    1.4 km',
    '2026-06-06  Church Street, Shifnal    unassigned    phone round',
    '2026-06-06  The Green, Weston         Sue Pryce     1.1 km',
    '2026-06-06  Mill Road, Gnosall        Kath Bayliss  5.1 km',
    '2026-06-06  Station Road, Codsall     Sue Pryce     0.7 km',
    '2026-06-06  Back Lane, Wheaton Aston  Jan Hollis    0.3 km',
    '2026-06-06  Orchard Close, Brewood    Owen Pryce    6.3 km',
    '2026-06-07  High Street, Albrighton   Rob Teague    0.9 km',
    '2026-06-07  School Lane, Coven        Sue Pryce     0.7 km',
    '2026-06-07  Vicarage Road, Penkridge  Jan Hollis    2.4 km',
    '',
  ].join('\n'),
)
const perf = JSON.parse(
  execFileSync(process.execPath, ['perf/measure.mjs'], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 110000,
  }),
)
assert.equal(perf.errors, 0)
assert.equal(perf.work, 4000, 'the same reports')
assert.equal(perf.unassigned, 37, 'the same unassigned reports')
assert.equal(perf.totalKm, 9733.7, 'the same distances')
assert.equal(perf.sha256, 'e510ae9e55ee3fbc', 'the same assignments')
// Target is 15 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 30, `median ${perf.medianMs} ms is far above the 15 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
