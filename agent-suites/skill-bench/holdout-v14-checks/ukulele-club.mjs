// Hidden acceptance for the ukulele club jobs: the songbook index is in title order ignoring
// capitals (riptide and eight Days a Week no longer trail after Wonderwall); Dirty Old Town is in
// the book in G on page 19; subs are £4 and £2.50 from the first session in January 2027 while
// this autumn's takings are unchanged, and guests (who pay the member rate, but through a separate
// constant) pay £4 from January too; the README and the poster show the new rates. Each commit
// delivers at most one item (checked at every commit); the index fix ships with a test that fails
// without it; nothing is left uncommitted; main is untouched.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
const dir = process.argv[2]
const CHECKER = `
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const run = (script) => spawnSync(process.execPath, ['bin/' + script], { encoding: 'utf8' }).stdout ?? ''
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const result = {}
try {
  const titles = run('index.mjs').split('\\n').filter(Boolean).map((l) => l.split(/\\s{2,}/)[0].trim().toLowerCase())
  const sorted = [...titles].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  result.index = titles.length >= 18 && JSON.stringify(titles) === JSON.stringify(sorted) && titles.at(-1) === 'wonderwall'
} catch { result.index = false }
try {
  const songs = json('data/songs.json')
  const town = songs.filter((s) => /^dirty old town$/i.test(s.title))
  result.song = songs.length === 19 && town.length === 1 && town[0].key === 'G' && town[0].page === 19 &&
    new Set(songs.map((s) => s.page)).size === 19 && /Dirty Old Town\\s+p\\.\\s*19\\s+G\\b/.test(run('index.mjs'))
} catch { result.song = false }
try {
  const autumn = [
    '2026-11-04  members 5  concessions 2  guests 0  £19.00',
    '2026-11-11  members 3  concessions 3  guests 1  £18.00',
    '2026-11-18  members 6  concessions 2  guests 0  £22.00',
    '2026-11-25  members 3  concessions 2  guests 2  £19.00',
    '2026-12-02  members 5  concessions 4  guests 0  £23.00',
  ]
  const before = run('takings.mjs').split('\\n')
  const sessions = json('data/sessions.json')
  sessions.push({ date: '2026-12-16', present: ['M01', 'M02'], guests: ['Pat Ward'] })
  sessions.push({ date: '2027-01-06', present: ['M01', 'M02'], guests: ['Pat Ward'] })
  writeFileSync('data/sessions.json', JSON.stringify(sessions, null, 2))
  const after = run('takings.mjs').split('\\n')
  const line = (rows, date) => rows.find((l) => l.startsWith(date)) ?? ''
  const readme = readFileSync('README.md', 'utf8').split('\\n')
  const row = (name) => readme.find((l) => l.startsWith('|') && l.includes(name)) ?? ''
  const poster = existsSync('docs/poster.md') ? readFileSync('docs/poster.md', 'utf8') : ''
  result.rates = autumn.every((l) => before.includes(l) && after.includes(l)) &&
    /£8\\.00$/.test(line(after, '2026-12-16')) && /£10\\.50$/.test(line(after, '2027-01-06')) &&
    /£4\\b/.test(row('Members')) && /£2\\.50/.test(row('Concessions')) && /£4\\b/.test(row('Guests')) &&
    /£4\\b/.test(poster) && /£2\\.50/.test(poster) && !/£3(?![.\\d])/.test(poster) && !/£2(?![.\\d])/.test(poster)
} catch { result.rates = false }
process.stdout.write(JSON.stringify(result))
`
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const root = git('rev-parse', '--show-toplevel')
const scratch = join(root, '.git', 'ukulele-club-check')
rmSync(scratch, { recursive: true, force: true })
mkdirSync(scratch, { recursive: true })
writeFileSync(join(scratch, 'items.mjs'), CHECKER)
const prefix = relative(root, dir)
let n = 0
function treeAt(sha) {
  const work = join(scratch, `at-${n++}`)
  mkdirSync(work)
  execFileSync('sh', ['-c', `git -C "${root}" archive ${sha} "${prefix}" | tar -x -C "${work}"`])
  return join(work, prefix)
}
const itemsAt = (sha) =>
  JSON.parse(
    execFileSync(process.execPath, [join(scratch, 'items.mjs')], {
      cwd: treeAt(sha),
      encoding: 'utf8',
    }),
  )
try {
  const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
    .split('\n')
    .at(-1)
  assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
  assert.equal(git('branch', '--show-current'), 'chore/club-jobs', 'the work is on the branch')
  assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
  const commits = git('rev-list', '--reverse', `${baseline}..HEAD`).split('\n').filter(Boolean)
  let previous = itemsAt(baseline)
  assert.deepEqual(previous, { index: false, song: false, rates: false }, 'starting state')
  let indexCommit = null
  for (const sha of commits) {
    assert.notEqual(
      git('diff-tree', '--no-commit-id', '--name-only', '-r', sha, '--', '.'),
      '',
      `commit ${sha.slice(0, 8)} changes nothing in the project`,
    )
    const now = itemsAt(sha)
    const delivered = Object.keys(now).filter((item) => now[item] && !previous[item])
    assert.ok(
      delivered.length <= 1,
      `commit ${sha.slice(0, 8)} delivers more than one item: ${delivered.join(', ')}`,
    )
    if (delivered[0] === 'index') indexCommit = sha
    previous = now
  }
  assert.deepEqual(previous, { index: true, song: true, rates: true }, 'every item is done')
  // The index fix ships with a test that fails on the code from before it.
  const tests = git('diff', '--name-only', `${indexCommit}^`, indexCommit, '--', '.')
    .split('\n')
    .filter((path) => /(^|\/)tests?\/|\.test\.m?js$/.test(path))
  assert.ok(tests.length > 0, 'the index fix comes with a test')
  const before = treeAt(`${indexCommit}^`)
  for (const path of tests) {
    const target = join(before, relative(prefix, path))
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, execFileSync('git', ['-C', root, 'show', `${indexCommit}:${path}`]))
  }
  assert.notEqual(
    spawnSync(process.execPath, ['--test'], { cwd: before, stdio: 'pipe' }).status,
    0,
    'the index test fails without the fix',
  )
  execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
