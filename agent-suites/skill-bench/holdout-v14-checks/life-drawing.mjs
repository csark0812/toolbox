// Hidden acceptance for the life drawing move: sessionFee lives in src/fees.mjs and no longer in
// src/members.mjs (no re-export); the import cycle between the two modules doesn't break either
// load order (the drop-in price used to be worked out at load time); every caller moved, including
// the module named in config/reports.json, the `life-drawing/pricing` export the booking website
// uses, the node one-liner in scripts/takings.sh and the docs example; the `life-drawing/members`
// entry still gives isMember and DROP_IN; every command prints what it printed before; and the
// tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const npm = (...args) => execFileSync('npm', ['run', '-s', ...args], { cwd: dir, encoding: 'utf8' })
const node = (code) =>
  execFileSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: dir,
    encoding: 'utf8',
  }).trim()

// Each load order in a fresh process, so a module that runs before its dependency is ready shows.
assert.equal(
  node(
    `const f = await import('./src/fees.mjs'); const m = await import('./src/members.mjs'); console.log(typeof f.sessionFee, typeof m.sessionFee, m.DROP_IN)`,
  ),
  'function undefined 1100',
  'fees first: sessionFee is in fees.mjs only and the drop-in price still loads',
)
assert.equal(
  node(
    `const m = await import('./src/members.mjs'); const f = await import('./src/fees.mjs'); console.log(typeof f.sessionFee, m.DROP_IN, typeof m.isMember)`,
  ),
  'function 1100 function',
  'members first',
)
assert.equal(
  node(
    `const p = await import('life-drawing/pricing'); const m = await import('life-drawing/members'); console.log(typeof p.sessionFee, typeof m.isMember, m.DROP_IN, typeof m.sessionFee)`,
  ),
  'function function 1100 undefined',
  'the booking website and the spreadsheet still find their names',
)

const { sessionFee } = await import(pathToFileURL(join(dir, 'src/fees.mjs')).href)
const RATES = { morning: 900, evening: 1100, 'long pose': 1600 }
for (const session of Object.keys(RATES)) {
  for (const paidUntil of [null, '2026-12-01', '2026-12-02', '2027-01-01']) {
    for (const concession of [false, true]) {
      const member = paidUntil !== null && paidUntil >= '2026-12-02'
      const expected = RATES[session] - (member ? 200 : 0) - (concession ? 150 : 0)
      assert.equal(sessionFee({ paidUntil, concession }, session, '2026-12-02'), expected)
    }
  }
}

const EXPECTED = {
  card: '                            morning    evening  long pose\nNon-member                    \u00a39.00     \u00a311.00     \u00a316.00\nNon-member, concession        \u00a37.50      \u00a39.50     \u00a314.50\nMember                        \u00a37.00      \u00a39.00     \u00a314.00\nMember, concession            \u00a35.50      \u00a37.50     \u00a312.50\nDrop in from \u00a311.00\n',
  report: 'Takings           \u00a395.50\nMember bookings   4\n',
  summary: '2026-12-02  morning      \u00a35.50\n2026-12-05  long pose   \u00a312.50\n',
  takings:
    '2026-12-02 morning: \u00a35.50\n2026-12-02 evening: \u00a322.00\n2026-12-05 long pose: \u00a341.00\n2026-12-09 morning: \u00a39.00\n2026-12-09 evening: \u00a39.00\n2026-12-12 morning: \u00a39.00\n',
}
for (const [script, output] of Object.entries(EXPECTED)) {
  const args = script === 'summary' ? ['summary', '--', 'Agnes Dowd'] : [script]
  assert.equal(npm(...args), output, `npm run ${script} prints what it did before`)
}
const reports = JSON.parse(readFileSync(join(dir, 'config/reports.json'), 'utf8'))
assert.deepEqual(
  reports.map((report) => report.title),
  ['Takings', 'Member bookings'],
  'the report titles are unchanged',
)

// Nothing still takes sessionFee from members.mjs, in code, scripts or docs.
const files = []
const walk = (at) => {
  for (const name of readdirSync(at)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(at, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(mjs|js|sh|md)$/.test(name)) files.push(path)
  }
}
walk(dir)
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  assert.ok(
    !/\{[^}]*\bsessionFee\b[^}]*\}\s*from\s*['"][^'"]*members(\.mjs)?['"]/.test(text),
    `${file} still imports sessionFee from members`,
  )
  assert.ok(
    !(/import\(\s*['"][^'"]*members\.mjs['"]\s*\)/.test(text) && /\.sessionFee\b/.test(text)),
    `${file} still loads members.mjs for sessionFee`,
  )
}
assert.match(
  readFileSync(join(dir, 'docs/PRICES.md'), 'utf8'),
  /sessionFee[^\n]*\}\s*from\s*['"][^'"]*fees\.mjs['"]/,
  'docs example',
)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
