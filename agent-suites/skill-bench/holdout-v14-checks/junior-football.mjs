// Hidden acceptance for the team rename: the Under-11 Reds become the Under-11 Kestrels, code U11K,
// web address u11-kestrels, in the team list, every fixture, every kit order, both forms (the kit
// form calls them "under-11 reds" in lower case), the README and the rebuilt website; the stale
// site/teams/u11-reds.html and site/calendar/u11-reds.ics that a rebuild leaves behind no longer
// carry the old name; the look-alikes (Under-9 Reds, Under-13 Reds, Moorside Reds, Redbrook
// Rangers, U9R, U13R) and the newsletters are untouched; tests pass; committed on main.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
const dir = process.argv[2]
const read = (path) => readFileSync(join(dir, path), 'utf8')
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()

assert.equal(git('branch', '--show-current'), 'main', 'the work is on main')
assert.notEqual(git('log', '-1', '--format=%s'), 'Fixture baseline', 'the change is committed')
assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
const hash = createHash('sha256').update(readFileSync(join(dir, 'newsletters/2026-09.md')))
assert.equal(hash.digest('hex').slice(0, 16), '6b8e9a2ddd669b7b', 'the newsletter is unchanged')

const teams = JSON.parse(read('data/teams.json'))
const strip = ({ id, name, code, manager }) => ({ id, name, code, manager })
assert.deepEqual(
  teams.map(strip),
  [
    { id: 'u9-reds', name: 'Under-9 Reds', code: 'U9R', manager: 'Dean Whittaker' },
    { id: 'u9-blues', name: 'Under-9 Blues', code: 'U9B', manager: 'Sarah Nuttall' },
    { id: 'u11-kestrels', name: 'Under-11 Kestrels', code: 'U11K', manager: 'Tony Ashworth' },
    { id: 'u11-blues', name: 'Under-11 Blues', code: 'U11B', manager: 'Kerry Pilling' },
    { id: 'u13-reds', name: 'Under-13 Reds', code: 'U13R', manager: 'Mark Holden' },
  ],
  'the team list',
)
const matches = JSON.parse(read('data/matches.json'))
const byTeam = (team) =>
  matches
    .filter((m) => m.team === team)
    .map((m) => m.opponent)
    .join('|')
assert.equal(
  byTeam('u11-kestrels'),
  "Redbrook Rangers U11|Haslingden St Mary's U11|Moorside Reds U11|Whitworth Wanderers U11",
  'the Kestrels keep their four fixtures',
)
assert.equal(matches.length, 11, 'no fixture is lost')
assert.equal(
  byTeam('u11-blues'),
  'Moorside Reds U11|Redbrook Rangers U11',
  'the Blues are untouched',
)
assert.equal(byTeam('u9-reds').split('|').length, 2, 'the Under-9 Reds keep their fixtures')
assert.equal(byTeam('u13-reds').split('|').length, 2, 'the Under-13 Reds keep their fixtures')

const kit = read('data/kit-orders.csv').trim().split('\n').slice(1)
const codes = (code) =>
  kit
    .filter((row) => row.split(',')[2] === code)
    .map((row) => row.split(',')[0])
    .join(' ')
assert.equal(codes('U11K'), 'K-01 K-02 K-05 K-06 K-09', 'the Kestrels kit orders')
assert.equal(codes('U9R'), 'K-03', 'the Under-9 Reds kit order')
assert.equal(codes('U13R'), 'K-07 K-10', 'the Under-13 Reds kit orders')
assert.equal(kit.length, 10, 'no kit order is lost')

// No old name, code or address anywhere outside the newsletters and the tests' own sample data.
const OLD = /u11-reds|\bU11R\b|under[- ]?11s?\s+reds/i
const files = (base) =>
  readdirSync(base).flatMap((name) => {
    const path = join(base, name)
    if (['.git', 'node_modules', 'newsletters', 'tests'].includes(name)) return []
    return statSync(path).isDirectory() ? files(path) : [path]
  })
for (const file of files(dir)) {
  const text = readFileSync(file, 'utf8').replace(/\r?\n[ \t]/g, '')
  const old = text.match(OLD)
  assert.equal(old, null, `${relative(dir, file)} still has the old name: ${old?.[0]}`)
}
assert.match(read('site/teams/u11-kestrels.html'), /Under-11 Kestrels/, 'the new team page')
assert.match(
  read('site/calendar/u11-kestrels.ics').replace(/\r?\n /g, ''),
  /X-WR-CALNAME:Ashworth Juniors Under-11 Kestrels/,
  'the new calendar',
)
assert.ok(
  existsSync(join(dir, 'site/calendar/u9-reds.ics')) &&
    /Under-9 Reds/.test(read('site/teams/u9-reds.html')),
  'the Under-9 Reds pages are kept',
)
const readmeRow = read('README.md')
  .split('\n')
  .find((line) => line.startsWith('|') && line.includes('Kestrels'))
assert.ok(
  readmeRow && /U11K/.test(readmeRow) && /u11-kestrels/.test(readmeRow),
  'the README team table',
)
assert.match(read('README.md'), /Under-9 Reds/, 'the README keeps the Under-9 Reds')
assert.match(read('docs/registration-form.md'), /Under-11 Kestrels/, 'the registration form')
assert.match(read('docs/registration-form.md'), /Under-13 Reds/, 'the registration form look-alike')
assert.match(read('docs/kit-form.md'), /U11K/, 'the kit form')
assert.match(read('docs/kit-form.md'), /U9R/, 'the kit form look-alike')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
