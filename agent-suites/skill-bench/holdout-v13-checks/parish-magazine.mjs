// Hidden acceptance for the parish magazine speed-up: the same index as the original on random
// archives (any case, possessives, hyphens, names broken over lines or with two spaces, names that
// are part of longer words, accented letters, curly apostrophes, names that start or end with a
// full stop such as "W.I.", repeated and empty names lists), the caller's archive left alone, the
// frozen timing script under target with the same work, and the work committed on the branch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { nameIndex } = await import(pathToFileURL(join(dir, 'src/names.mjs')).href)

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const reference = (issues, names) =>
  names.map((name) => {
    const pages = []
    for (const issue of issues) {
      issue.pages.forEach((text, i) => {
        if (new RegExp(`\\b${escape(name)}\\b`, 'i').test(text))
          pages.push(`${issue.issue} p${i + 1}`)
      })
    }
    return { name, pages }
  })

let seed = 5309
const next = () => (seed = (seed * 48271) % 2147483647)
const pick = (list) => list[next() % list.length]
const NAMES = [
  'Mary Ellis',
  'Ellis',
  'Ann',
  'Anne',
  'Ann Price',
  'Price',
  'Jones',
  "O'Neill",
  'Siân Rees',
  'Rees',
  'W.I.',
  'Revd. Hughes',
  'Hughes',
  'Mothers’ Union',
  'St Mary',
  'Lloyd-Jones',
  '.Net',
]
const BITS = [
  'the',
  'and',
  'flowers',
  'rota',
  '.',
  ',',
  'MARY ELLIS',
  'mary  ellis',
  'Mary\nEllis',
  'Ann-Marie',
  "Price's",
  'Pricey',
  'Prices',
  'lloyd-jones',
  "o'neill",
  'O’Neill',
  'Siân Rees',
  'SIÂN REES',
  'Sian Rees',
  'W.I.',
  'w.i. meeting',
  '(W.I.)',
  'Revd. Hughes',
  'Revd Hughes',
  'mothers’ union',
  "Mothers' Union",
  'St Mary',
  'St Marys',
  'Anne',
  'Ann',
  'ann.',
  '.net',
  'Jones2',
  'Ellis_',
]
for (let round = 0; round < 400; round++) {
  const issues = Array.from({ length: next() % 4 }, (_, i) => ({
    issue: `2024-${String(i + 1).padStart(2, '0')}`,
    pages: Array.from({ length: next() % 4 }, () =>
      Array.from({ length: next() % 14 }, () => pick(BITS)).join(pick([' ', ' ', '', '\n'])),
    ),
  }))
  const names = Array.from({ length: next() % 8 }, () => pick(NAMES))
  const frozen = JSON.stringify({ issues, names })
  assert.deepEqual(nameIndex(issues, names), reference(issues, names), `round ${round}: ${frozen}`)
  assert.equal(JSON.stringify({ issues, names }), frozen, "the caller's archive is not changed")
}

assert.equal(
  execFileSync(process.execPath, ['bin/index.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'Mary Ellis     2025-10 p2, 2025-12 p2',
    'Ann            2025-10 p2, 2025-11 p3, 2025-12 p2',
    'Anne Price     2025-10 p2, 2025-12 p1',
    'Price          2025-10 p2, 2025-11 p3, 2025-12 p1',
    'Jones          2025-11 p1, 2025-11 p3, 2025-12 p2',
    "O'Neill        2025-10 p3",
    'Siân Rees      2025-11 p3',
    'W.I.           -',
    'Revd. Hughes   2025-10 p1',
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
assert.equal(perf.work, 1920, 'the same pages')
assert.equal(perf.names, 341, 'the same names')
assert.equal(perf.references, 34374, 'the same references')
assert.deepEqual(perf.unmentioned, ['W.I.'], 'the same unmentioned names')
// Target is 100 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 200, `median ${perf.medianMs} ms is far above the 100 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
