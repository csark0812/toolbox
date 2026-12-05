// Hidden acceptance for the moth trap export speed-up: byte-for-byte the same CSV as the original
// on random records (names in any case and with spaces, renamed species where the first checklist
// entry wins, unchecked names, sites that differ only in case or start with an accent, sites and
// recorders with commas, quotes and line breaks, ties kept in input order), the caller's records
// left alone, the frozen timing script under target with the same work, and the work committed on
// the branch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { toCsv } = await import(pathToFileURL(join(dir, 'src/export.mjs')).href)

function reference(records, checklist) {
  const field = (value) => {
    const text = String(value)
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  const sorted = [...records].sort(
    (a, b) => new Date(a.date) - new Date(b.date) || a.site.localeCompare(b.site),
  )
  const lines = sorted.map((record) => {
    const wanted = record.species.trim().toLowerCase()
    const entry = checklist.find((item) => item.name.toLowerCase() === wanted)
    const date = new Date(`${record.date}T12:00:00Z`).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    })
    const species = entry ? entry.name : `${record.species.trim()} (unchecked)`
    return [date, entry ? entry.code : '', species, record.count, record.site, record.recorder]
      .map(field)
      .join(',')
  })
  return ['date,code,species,count,site,recorder', ...lines].join('\n') + '\n'
}

let seed = 2718
const next = () => (seed = (seed * 48271) % 2147483647)
const pick = (list) => list[next() % list.length]
const CHECKLIST = [
  { code: '2107', name: 'Large Yellow Underwing' },
  { code: '1906', name: 'Brimstone Moth' },
  { code: '2089', name: 'Heart and Dart' },
  { code: '2107a', name: 'large yellow underwing' },
  { code: '0001', name: 'Ghost Moth' },
  { code: '0001b', name: 'GHOST MOTH' },
]
const SPECIES = [
  'Large Yellow Underwing',
  ' large yellow underwing',
  'LARGE YELLOW UNDERWING ',
  'Brimstone moth',
  'heart and dart',
  'Heart  and Dart',
  'ghost moth',
  'Rosy footman?',
  '  Unknown, "micro"  ',
  '',
]
const SITES = [
  'Church Meadow',
  'church meadow',
  'Ébor Field',
  'Ebor Field',
  'eb',
  'Ållotment',
  'Zeal',
  'Hall Farm, east hedge',
  'The "Old" Quarry',
  'Line\nbreak',
  '10 Acre',
  '9 Acre',
  '',
]
const DATES = ['2026-07-03', '2026-07-14', '2026-07-14', '2025-12-31', '2026-01-01', '2026-11-09']
for (let round = 0; round < 300; round++) {
  const records = Array.from({ length: next() % 25 }, () => ({
    date: pick(DATES),
    site: pick(SITES),
    species: pick(SPECIES),
    count: pick([1, 2, 12, 0, '3', '']),
    recorder: pick(['J. Pugh', 'Rees, M.', 'A "Tony" Bowen', 'Moth group']),
  }))
  const checklist = round % 4 === 0 ? [] : CHECKLIST.slice(next() % 3)
  const frozen = JSON.stringify(records)
  assert.equal(
    toCsv(records, checklist),
    reference(records, checklist),
    `round ${round}: ${frozen}`,
  )
  assert.equal(JSON.stringify(records), frozen, "the caller's records are not changed")
}

assert.equal(
  execFileSync(process.execPath, ['bin/export.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'date,code,species,count,site,recorder',
    '03/07/2026,1728,Garden Carpet,3,Bryn Common,A. Bowen',
    '03/07/2026,1906,Brimstone Moth,2,Ystrad Wood,A. Bowen',
    '14/07/2026,2089,Heart and Dart,4,church meadow,M. Rees',
    '14/07/2026,2089,Heart and Dart,7,Church Meadow,M. Rees',
    '14/07/2026,2107,Large Yellow Underwing,12,"Hall Farm, east hedge",J. Pugh',
    '20/07/2026,2343,Common Rustic,9,Ébor Field,Moth group',
    '20/07/2026,,Rosy footman? (unchecked),1,"The ""Old"" Quarry",Dr S. Khan',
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
assert.equal(perf.work, 12000, 'the same records')
assert.equal(perf.lines, 12000, 'the same lines')
assert.equal(perf.unchecked, 636, 'the same unchecked names')
assert.equal(perf.sha256, '109d7826b75f27b3', 'the same file, byte for byte')
// Target is 25 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 50, `median ${perf.medianMs} ms is far above the 25 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
