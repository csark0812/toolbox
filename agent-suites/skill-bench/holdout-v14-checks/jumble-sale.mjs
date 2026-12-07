// Hidden acceptance for the jumble sale prices: parsePrice() in src/price.mjs reads the sticker
// forms (£3, £2.50, £0.75, 50p, free in any case, spaces around) and rejects the rest with a
// RangeError quoting the text (£1.5, £1 50, 2.50, 05p, £0, over £500, inner spaces) or a TypeError
// for non-strings; `npm run sales -- --by-stall` prints the exact stall lines (the Books and Plants
// tie on £7.25 in name order), the total, the four unreadable prices on stderr and exits 0; the
// plain listing is unchanged; no sales and a bad option behave as asked; the README documents the
// option and the tests pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { parsePrice } = await import(pathToFileURL(join(dir, 'src/price.mjs')).href)
assert.equal(typeof parsePrice, 'function', 'parsePrice is exported from src/price.mjs')

const valid = {
  '£3': 300,
  '£2.50': 250,
  '£0.75': 75,
  '£0.01': 1,
  '£10': 1000,
  '£500': 50000,
  '£500.00': 50000,
  '50p': 50,
  '1p': 1,
  '99p': 99,
  free: 0,
  FREE: 0,
  Free: 0,
  ' £3.50': 350,
  '£1 ': 100,
  '  75p  ': 75,
}
for (const [text, pence] of Object.entries(valid))
  assert.equal(parsePrice(text), pence, `parsePrice(${JSON.stringify(text)})`)
const invalid = [
  '£1.5',
  '£1 50',
  '2.50',
  '05p',
  '£05',
  '£0',
  '£0.00',
  '£500.01',
  '£501',
  '100p',
  '0p',
  '£1,000',
  '£ 2',
  '£2.',
  '£.50',
  '£-2',
  '-£2',
  '£2.505',
  '50 p',
  'p50',
  '£2p',
  '£1e2',
  '',
  '   ',
  'free!',
  'fre e',
  '£2 for 3',
]
for (const text of invalid)
  assert.throws(
    () => parsePrice(text),
    (error) => error instanceof RangeError && (!text.trim() || error.message.includes(text)),
    `parsePrice(${JSON.stringify(text)}) throws a RangeError quoting it`,
  )
for (const value of [3, null, undefined, {}, ['£1']])
  assert.throws(() => parsePrice(value), TypeError, `parsePrice(${String(value)}) is a TypeError`)

const run = (cwd, ...args) =>
  spawnSync(process.execPath, ['bin/sales.mjs', ...args], { cwd, encoding: 'utf8' })
const byStall = run(dir, '--by-stall')
assert.equal(byStall.status, 0, '--by-stall exits 0')
assert.equal(
  byStall.stdout,
  [
    'Clothes: £23.00 from 6 items',
    'Bric-a-brac: £21.70 from 5 items',
    'Cakes: £13.90 from 6 items',
    'Toys: £10.00 from 6 items',
    'Books: £7.25 from 6 items',
    'Plants: £7.25 from 3 items',
    'Total: £83.10 from 32 items',
    '',
  ].join('\n'),
  'the --by-stall output',
)
assert.equal(
  byStall.stderr,
  [
    'jumble: S-014 price "£1.5" not understood',
    'jumble: S-021 price "£1 50" not understood',
    'jumble: S-027 price "2.50" not understood',
    'jumble: S-035 price "05p" not understood',
    '',
  ].join('\n'),
  'the unreadable prices on stderr',
)
const plain = run(dir)
assert.equal(
  createHash('sha256').update(plain.stdout).digest('hex').slice(0, 16),
  '8cca9bc31f706eaa',
  'npm run sales without the option is unchanged',
)
const bad = run(dir, '--by-stal')
assert.equal(bad.status, 2, 'an unknown option exits 2')
assert.equal(bad.stdout, '', 'an unknown option prints nothing on stdout')
assert.notEqual(bad.stderr.trim(), '', 'an unknown option says what is wrong')

const copy = mkdtempSync(join(tmpdir(), 'jumble-'))
try {
  cpSync(dir, copy, { recursive: true, filter: (path) => !path.includes('.git') })
  writeFileSync(join(copy, 'data/sales.csv'), 'id,time,stall,item,price\n')
  const none = run(copy, '--by-stall')
  assert.equal(none.status, 0, 'no sales exits 0')
  assert.equal(none.stdout, 'No sales.\n', 'no sales')
  writeFileSync(
    join(copy, 'data/sales.csv'),
    'id,time,stall,item,price\nS-001,10:00,Plants,Fern,£1\nS-002,10:01,Books,Atlas,free\n',
  )
  const one = run(copy, '--by-stall')
  assert.equal(
    one.stdout,
    'Plants: £1.00 from 1 item\nBooks: £0.00 from 1 item\nTotal: £1.00 from 2 items\n',
    'one item, and a stall that only gave things away',
  )
} finally {
  rmSync(copy, { recursive: true, force: true })
}

const readme = readFileSync(join(dir, 'README.md'), 'utf8')
assert.match(readme, /--by-stall/, 'the README documents --by-stall')
assert.match(readme, /50p/, 'the README describes the price forms')
const suite = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
assert.equal(suite.status, 0, 'the tests pass')
