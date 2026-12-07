// Hidden acceptance for the ukulele loans rename: src/loans.mjs exports lateCharge and no longer
// fine; every caller moved, including the name-built lookup in bin/club.mjs, the `fn` in
// config/letter-fields.json, the node one-liner in scripts/treasurer.sh and the docs example;
// the stored `fine` on returned loans, the `{{fine}}` placeholder, the treasurer's `fine` column
// and the `npm run fines` command are untouched; every command prints what it printed before;
// and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const npm = (script) => execFileSync('npm', ['run', '-s', script], { cwd: dir, encoding: 'utf8' })

const loans = await import(pathToFileURL(join(dir, 'src/loans.mjs')).href)
assert.equal(typeof loans.lateCharge, 'function', 'src/loans.mjs exports lateCharge')
assert.equal(loans.fine, undefined, 'fine is gone from src/loans.mjs')
assert.equal(
  loans.lateCharge({ due: '2026-09-01', returned: '2026-11-02', fine: 900 }, '2026-11-30'),
  900,
  'a returned loan still charges the `fine` stored on it',
)
assert.equal(loans.lateCharge({ due: '2026-11-01' }, '2026-11-08'), 140)

const EXPECTED = {
  fines:
    'Bev Thornley     \u00a34.40\nMarian Pole      \u00a39.00\nRay Clegg       \u00a310.00\nYasmin Karim     \u00a33.10\n',
  overdue:
    'Bev Thornley  Tenor #2     due 2026-11-17, 13 days late\nRay Clegg     Baritone #1  due 2026-07-29, 124 days late\nYasmin Karim  Concert #3   due 2026-11-22, 8 days late\n',
  letters:
    "Dear Bev Thornley,\n\nThe club's Tenor #2 was due back on 2026-11-17 and is now 13 days late.\nThe late charge so far is \u00a32.60. Please bring it to Thursday's session.\n\nStrummers Ukulele Club\n\n---\nDear Ray Clegg,\n\nThe club's Baritone #1 was due back on 2026-07-29 and is now 124 days late.\nThe late charge so far is \u00a310.00. Please bring it to Thursday's session.\n\nStrummers Ukulele Club\n\n---\nDear Yasmin Karim,\n\nThe club's Concert #3 was due back on 2026-11-22 and is now 8 days late.\nThe late charge so far is \u00a31.60. Please bring it to Thursday's session.\n\nStrummers Ukulele Club\n\n",
  treasurer:
    'member,instrument,returned,fine\nBev Thornley,Soprano #3,2026-10-08,1.80\nBev Thornley,Tenor #2,,2.60\nMarian Pole,Soprano #1,2026-11-02,9.00\nRay Clegg,Baritone #1,,10.00\nYasmin Karim,Concert #2,2026-11-06,1.50\nYasmin Karim,Concert #3,,1.60\n',
}
for (const [script, output] of Object.entries(EXPECTED)) {
  assert.equal(npm(script), output, `npm run ${script} prints what it did before`)
}

const hash = (file) =>
  createHash('sha256')
    .update(readFileSync(join(dir, file)))
    .digest('hex')
assert.equal(
  hash('data/loans.json'),
  '514a94ea86e8ba284b47c461747facab043954fc236c9dc23545b73ab5eb3c8a',
  'data/loans.json is unchanged',
)
assert.equal(
  hash('templates/reminder.txt'),
  '36095f9d33aeb4d97322ce0626f4c775ca242c8ec0f90494ee8798047407925c',
  'the mail-merge template is unchanged',
)
const fields = JSON.parse(readFileSync(join(dir, 'config/letter-fields.json'), 'utf8'))
assert.deepEqual(
  fields.map((field) => field.placeholder),
  ['member', 'instrument', 'due', 'daysLate', 'fine'],
  'the letter placeholders keep their names',
)
const scripts = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts
assert.ok(scripts.fines, '`npm run fines` is still there')

// No call, import or name lookup of the old function is left in code, scripts, config or docs.
const files = []
const walk = (at) => {
  for (const name of readdirSync(at)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(at, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(mjs|js|sh|md)$/.test(name) || name === 'letter-fields.json') files.push(path)
  }
}
walk(dir)
const stale = /\bfine\s*\(|\{[^}]*\bfine\b[^}]*\}\s*from|"fn":\s*"fine"|\b(m|loans)\.fine\b/
for (const file of files) {
  assert.ok(!stale.test(readFileSync(file, 'utf8')), `${file} still uses fine as a function`)
}
assert.match(readFileSync(join(dir, 'docs/LENDING.md'), 'utf8'), /lateCharge\(/, 'docs example')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
