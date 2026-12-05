// Hidden acceptance for the wholefood co-op rename: src/orders.mjs exports basketTotal and no
// longer orderTotal; every caller moved, including the name-built `${kind}Total` lookup in
// summary.mjs, the `fn` in config/weekly-columns.json and the node one-liner in scripts/friday.sh;
// the stored `orderTotal` on closed orders, the weekly sheet's `orderTotal` heading and the
// orders file are untouched; every command prints what it printed before; and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const run = (...args) =>
  execFileSync(process.execPath, ['bin/co-op.mjs', ...args], { cwd: dir, encoding: 'utf8' })
const lines = (...rows) => [...rows, ''].join('\n')

const orders = await import(pathToFileURL(join(dir, 'src/orders.mjs')).href)
assert.equal(typeof orders.basketTotal, 'function', 'src/orders.mjs exports basketTotal')
assert.equal(orders.orderTotal, undefined, 'orderTotal is gone from src/orders.mjs')

const W48 = lines(
  'member,orderTotal,delivery,charged',
  'Nell Garside,7.28,2.50,9.78',
  'Oscar Feld,30.72,0.00,30.72',
  'Priti Rao,1.55,0.00,1.55',
  '# goods 39.55, delivery 2.50',
)
assert.equal(run('weekly', '2026-W48'), W48, 'weekly sheet for an open week')
assert.equal(
  run('weekly', '2026-W46'),
  lines(
    'member,orderTotal,delivery,charged',
    'Nell Garside,9.00,2.50,11.10',
    'Oscar Feld,28.38,0.00,27.58',
    '# goods 37.38, delivery 2.50',
  ),
  'weekly sheet for a closed week',
)
assert.equal(
  run('statement', 'Nell Garside'),
  lines('2026-W46  £ 11.10', '2026-W47  £ 30.07', '2026-W48  £  9.78'),
  'statement charges closed orders at their stored figure',
)
assert.equal(run('statement', 'Oscar Feld'), lines('2026-W46  £ 27.58', '2026-W48  £ 30.72'))
assert.equal(
  execFileSync('sh', ['scripts/friday.sh', '2026-W48'], { cwd: dir, encoding: 'utf8' }),
  `${W48}Wholesale order for 2026-W48: £39.55\n`,
  'the Friday close',
)

const { weekTotals } = await import(pathToFileURL(join(dir, 'src/summary.mjs')).href)
const prices = { oats: 245 }
const week = [{ delivery: true, lines: [{ item: 'oats', qty: 3 }] }]
assert.deepEqual(weekTotals(week, prices), { order: 735, delivery: 250 }, 'week totals keys')
const closed = { delivery: true, lines: [{ item: 'oats', qty: 2 }], orderTotal: 460 }
assert.equal(orders.charged(closed, prices), 710, 'the stored orderTotal is still read')

const sha = createHash('sha256')
  .update(readFileSync(join(dir, 'data/orders.json')))
  .digest('hex')
assert.equal(
  sha,
  '252fee38e6247d0b60ac33dd36fbbd08ce9fc74f1192f3b3cd27945fb9c9cc87',
  'data/orders.json is unchanged',
)
const columns = JSON.parse(readFileSync(join(dir, 'config/weekly-columns.json'), 'utf8'))
assert.deepEqual(
  columns.map((column) => column.header),
  ['member', 'orderTotal', 'delivery', 'charged'],
  'the weekly sheet keeps its headings',
)

// No call, import or name lookup of the old function is left in code, scripts or docs.
const files = []
const walk = (at) => {
  for (const name of readdirSync(at)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(at, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(mjs|js|sh|md)$/.test(name) || name === 'weekly-columns.json') files.push(path)
  }
}
walk(dir)
const stale =
  /\borderTotal\s*\(|\{[^}]*\borderTotal\b[^}]*\}\s*from|"fn":\s*"orderTotal"|\b(m|api|orders)\.orderTotal\b/
for (const file of files) {
  assert.ok(!stale.test(readFileSync(file, 'utf8')), `${file} still uses orderTotal as a function`)
}
assert.match(readFileSync(join(dir, 'docs/HOWTO.md'), 'utf8'), /basketTotal\(/, 'docs example')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
