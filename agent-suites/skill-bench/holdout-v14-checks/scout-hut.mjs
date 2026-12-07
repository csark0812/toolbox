// Hidden acceptance for the scout hut clash speed-up: the same pairs in the same order as the
// original on random bookings (whole hut, cancelled, back to back, bookings past midnight, times
// typed without a leading zero that the original never matches), the caller's bookings left
// alone, the frozen timing script under target with the same work, and the work committed.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { clashes } = await import(pathToFileURL(join(dir, 'src/clashes.mjs')).href)

function reference(bookings) {
  const space = (a, b) => a.room === b.room || a.room === 'whole hut' || b.room === 'whole hut'
  const at = (b, time) => new Date(`${b.date}T${time}`)
  const found = []
  for (let i = 0; i < bookings.length; i++) {
    for (let j = i + 1; j < bookings.length; j++) {
      const [a, b] = [bookings[i], bookings[j]]
      if (a.status === 'cancelled' || b.status === 'cancelled') continue
      const overlap =
        a.date === b.date && at(a, a.start) < at(b, b.end) && at(b, b.start) < at(a, a.end)
      if (space(a, b) && overlap) found.push([a.id, b.id])
    }
  }
  return found
}

let seed = 8807
const next = () => (seed = (seed * 48271) % 2147483647)
const pick = (list) => list[next() % list.length]
const ROOMS = ['hall', 'kitchen', 'den', 'whole hut']
const TIMES = [
  '07:00',
  '8:30',
  '09:00',
  '9:30',
  '09:30',
  '10:00',
  '11:15',
  '12:00',
  '13:45',
  '18:00',
  '19:00',
  '21:30',
  '23:00',
  '00:30',
]
for (let round = 0; round < 300; round++) {
  const bookings = Array.from({ length: next() % 40 }, (_, n) => ({
    id: `b${n}`,
    room: pick(ROOMS),
    date: pick(['2026-10-03', '2026-10-04', '2026-10-10']),
    start: pick(TIMES),
    end: pick(TIMES),
    group: 'G',
    status: next() % 6 === 0 ? 'cancelled' : 'confirmed',
  }))
  const frozen = JSON.stringify(bookings)
  assert.deepEqual(clashes(bookings), reference(bookings), frozen)
  assert.equal(JSON.stringify(bookings), frozen, "the caller's bookings are not changed")
}

assert.equal(
  execFileSync(process.execPath, ['bin/clashes.mjs'], { cwd: dir, encoding: 'utf8' })
    .trim()
    .split('\n')
    .at(-1),
  '3 clashes in 15 bookings',
)
const perf = JSON.parse(
  execFileSync(process.execPath, ['perf/measure.mjs'], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 110000,
  }),
)
assert.equal(perf.errors, 0)
assert.equal(perf.work, 3000, 'the same bookings')
assert.equal(perf.clashes, 1374, 'the same number of clashes')
assert.equal(perf.sha256, 'e0033218f447618f', 'the same clashes in the same order')
// Target is 5 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 10, `median ${perf.medianMs} ms is far above the 5 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
