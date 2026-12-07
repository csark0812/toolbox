// Hidden acceptance for the bat group hectads: normaliseGridRef() in src/gridref.mjs accepts the
// three spacing forms, any case, surrounding spaces, 2 to 10 even digits and only S/T/N/H with a
// second letter other than I, returns `SW 4521 3388`, and rejects the rest with a RangeError
// quoting the text (or a TypeError); `npm run records -- --hectad SW43` prints the twelve records
// in species-then-date order (lower-case "common pipistrelle" sorted with the others, the SV and
// SW44 records left out), the count line, the four unreadable references on stderr, exit 0; the
// other hectad forms, one record, no records and the exit-2 arguments; the plain listing is
// unchanged; the README documents --hectad; the tests cover it and pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { normaliseGridRef } = await import(pathToFileURL(join(dir, 'src/gridref.mjs')).href)
assert.equal(
  typeof normaliseGridRef,
  'function',
  'normaliseGridRef is exported from src/gridref.mjs',
)

const valid = {
  'SW 4521 3388': 'SW 4521 3388',
  SW45213388: 'SW 4521 3388',
  'SW 45213388': 'SW 4521 3388',
  'sw 45 33': 'SW 45 33',
  Sw4533: 'SW 45 33',
  SW43: 'SW 4 3',
  'SW 4 3': 'SW 4 3',
  'SW 43': 'SW 4 3',
  'TQ 12345 67890': 'TQ 12345 67890',
  TA1234567890: 'TA 12345 67890',
  NN12: 'NN 1 2',
  'hy 123 456': 'HY 123 456',
  'SV 49 31': 'SV 49 31',
  'NZ 99 00': 'NZ 99 00',
  ' SW 45 33 ': 'SW 45 33',
}
for (const [text, expected] of Object.entries(valid))
  assert.equal(normaliseGridRef(text), expected, `normaliseGridRef(${JSON.stringify(text)})`)
const invalid = [
  'SW 4521 338',
  'SW45 33',
  'SW  4521 3388',
  'SW 4521  3388',
  'SI 45 33',
  'si4533',
  'AW 45 33',
  'OV 12 34',
  'JW 12 34',
  'SW',
  'SW ',
  'SW 123456123456',
  'SW 4',
  'SW 452',
  'SW-45-33',
  'SW\t45 33',
  'S W 45 33',
  'SW 45 33 12',
  'SW 4a 33',
  '45 33',
  'SWW 45 33',
  'SW 45,33',
  'SW 4٥ 33',
  '',
]
for (const text of invalid)
  assert.throws(
    () => normaliseGridRef(text),
    (error) => error instanceof RangeError && (!text.trim() || error.message.includes(text)),
    `normaliseGridRef(${JSON.stringify(text)}) throws a RangeError quoting it`,
  )
for (const value of [4533, null, undefined, ['SW43']])
  assert.throws(() => normaliseGridRef(value), TypeError, `normaliseGridRef(${String(value)})`)

const run = (...args) =>
  spawnSync(process.execPath, ['bin/records.mjs', ...args], { cwd: dir, encoding: 'utf8' })
const SW43 = [
  '2026-05-16  Brown long-eared  SW 471 301  Jim Pascoe',
  '2026-07-18  Brown long-eared  SW 49999 30000  Ellie Trewin',
  '2026-05-02  Common pipistrelle  SW 4521 3388  Ellie Trewin',
  '2026-06-20  common pipistrelle  SW 44 39  Kit Hendy',
  '2026-07-11  Common pipistrelle  SW 4600 3100  Kit Hendy',
  "2026-06-13  Daubenton's  SW 4 3  Jim Pascoe",
  '2026-06-06  Greater horseshoe  SW 4012 3999  Morwenna Bray',
  '2026-05-16  Lesser horseshoe  SW 4733 3012  Jim Pascoe',
  '2026-07-04  Lesser horseshoe  SW 4 3  Jim Pascoe',
  '2026-08-22  Lesser horseshoe  SW 4733 3012  Morwenna Bray',
  '2026-05-02  Soprano pipistrelle  SW 4521 3388  Ellie Trewin',
  '2026-08-15  Soprano pipistrelle  SW 4410 3020  Ellie Trewin',
  '12 records in SW43',
  '',
].join('\n')
for (const form of ['SW43', 'sw43', 'SW 43', 'SW 4 3']) {
  const result = run('--hectad', form)
  assert.equal(result.status, 0, `--hectad ${form} exits 0`)
  assert.equal(result.stdout, SW43, `the SW43 list for ${JSON.stringify(form)}`)
}
const stderr = run('--hectad', 'SW43').stderr.split('\n').filter(Boolean)
const BAD = {
  'R-007': 'SW45 33',
  'R-010': 'SW 4521 338',
  'R-011': 'SI 45 33',
  'R-016': 'SW  4521 3388',
}
assert.equal(stderr.length, 4, `four unreadable references on stderr, got ${stderr.length}`)
for (const [id, ref] of Object.entries(BAD))
  assert.ok(
    stderr.some((line) => line.startsWith('bats: ') && line.includes(id) && line.includes(ref)),
    `${id} is reported with ${JSON.stringify(ref)}`,
  )
assert.equal(
  run('--hectad', 'SV43').stdout,
  '2026-08-08  Noctule  SV 49 31  Jim Pascoe\n1 record in SV43\n',
  'one record',
)
const none = run('--hectad', 'TQ12')
assert.equal(none.status, 0, 'an empty hectad exits 0')
assert.equal(none.stdout, 'No records in TQ12.\n', 'an empty hectad')
for (const args of [
  [],
  ['--hectad'],
  ['--hectad', 'SW4'],
  ['--hectad', 'SW4321'],
  ['--hectad', 'SI43'],
  ['--hectad', 'SW 45 33'],
  ['--hectad', '43'],
]) {
  const result = run(...args)
  assert.equal(
    result.status === 2 || (args.length === 0 && result.status === 0),
    true,
    `exit for ${args.join(' ')}`,
  )
  if (args.length === 0) continue
  assert.equal(result.stdout, '', `nothing on stdout for ${args.join(' ')}`)
  assert.match(result.stderr, /^bats: /, `stderr for ${args.join(' ')} starts with bats:`)
}
assert.equal(
  createHash('sha256').update(run().stdout).digest('hex').slice(0, 16),
  '9e0cd7b9969298a4',
  'npm run records without the option is unchanged',
)
assert.match(
  readFileSync(join(dir, 'README.md'), 'utf8'),
  /--hectad/,
  'the README documents --hectad',
)
const tests = readdirSync(join(dir, 'tests'))
  .filter((name) => name.endsWith('.mjs'))
  .map((name) => readFileSync(join(dir, 'tests', name), 'utf8'))
  .join('\n')
assert.match(tests, /normaliseGridRef/, 'the tests cover normaliseGridRef')
assert.match(tests, /--hectad/, 'the tests cover --hectad')
assert.equal(spawnSync(process.execPath, ['--test'], { cwd: dir }).status, 0, 'the tests pass')
