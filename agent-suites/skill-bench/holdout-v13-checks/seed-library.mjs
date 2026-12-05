// Hidden acceptance for the seed library's sowing months: parseSowingWindow() reads single months
// and ranges (hyphen or en dash, no space or one space on each side, wrapping the year end), comma
// lists without overlaps, three-letter, `Sept` and full month names in any case, and rejects
// everything else with a RangeError (TypeError for non-strings). `npm run seeds -- --sow <month>`
// prints the exact list, the singular forms and the nothing line, reports unreadable windows on
// stderr with exit 0, and exits 2 with nothing on stdout for a missing or bad month. The plain
// catalogue is unchanged, the README documents --sow, and the tests grew and pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { parseSowingWindow } = await import(pathToFileURL(join(dir, 'src/sowing.mjs')).href)

const ok = {
  Mar: [3],
  march: [3],
  SEPT: [9],
  september: [9],
  'Sept-Oct': [9, 10],
  'Mar-May': [3, 4, 5],
  'mar–may': [3, 4, 5],
  'Mar - May': [3, 4, 5],
  'Mar – May': [3, 4, 5],
  'March - July': [3, 4, 5, 6, 7],
  'Oct-Feb': [1, 2, 10, 11, 12],
  'Dec-Jan': [1, 12],
  'Jan-Dec': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  'Oct-Nov, Feb-Mar': [2, 3, 10, 11],
  'Jan-Mar, Oct': [1, 2, 3, 10],
  'aug, OCT, December': [8, 10, 12],
}
for (const [text, months] of Object.entries(ok))
  assert.deepEqual(parseSowingWindow(text), months, `parseSowingWindow(${JSON.stringify(text)})`)
const bad = [
  '',
  ' Mar',
  'Mar ',
  'Mar-Mar',
  'Mar -May',
  'Mar- May',
  'Mar  -  May',
  'Mar--May',
  'Mar—May',
  'Mar to May',
  'Mar-May-Jul',
  'Mar-',
  '-May',
  'Mar-May,Aug',
  'Mar-May,  Aug',
  'Mar-May, ',
  'Feb-Apr, Mar-May',
  'Mar, Mar',
  'Oct-Feb, Jan',
  'Marc',
  'Septe',
  'Ma',
  '3-5',
  'All year',
  'Jun.',
]
for (const text of bad)
  assert.throws(
    () => parseSowingWindow(text),
    RangeError,
    `parseSowingWindow(${JSON.stringify(text)}) throws a RangeError`,
  )
for (const value of [undefined, null, 3, ['Mar'], { sow: 'Mar' }])
  assert.throws(() => parseSowingWindow(value), TypeError, `parseSowingWindow(${value}) TypeError`)

const run = (cwd, ...args) =>
  spawnSync(process.execPath, ['bin/seeds.mjs', ...args], { cwd, encoding: 'utf8' })
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)
assert.equal(hash(run(dir).stdout), 'a3295bac8022a73f', 'the plain catalogue is unchanged')

function expectList(month, lines) {
  const result = run(dir, '--sow', month)
  assert.equal(result.status, 0, `--sow ${month} exits 0`)
  assert.equal(result.stdout, lines.join('\n') + '\n', `--sow ${month} output`)
  const errors = result.stderr.trim().split('\n')
  assert.equal(errors.length, 3, `--sow ${month}: three unreadable windows on stderr`)
  for (const [i, [id, text]] of [
    ['S-14', 'All year'],
    ['S-15', 'Feb to Apr'],
    ['S-21', 'Mar-Mar'],
  ].entries()) {
    assert.ok(errors[i].startsWith('seeds: '), 'stderr starts with seeds: ')
    assert.ok(errors[i].includes(id) && errors[i].includes(text), `stderr names ${id} and ${text}`)
  }
}
expectList('Mar', [
  'Beetroot: Boltardy, 5 packets',
  'Broad bean: Aquadulce Claudia, 6 packets',
  'Broad bean: The Sutton, 2 packets',
  'Carrot: Early Nantes 2, 4 packets',
  'Cauliflower: All the Year Round, 2 packets',
  'Leek: Musselburgh, 1 packet',
  'Parsnip: Gladiator, 2 packets',
  'Pea: Kelvedon Wonder, 5 packets',
  'Spinach: Perpetual, 4 packets',
  '9 varieties to sow in March',
])
expectList('april', [
  'Beetroot: albina Vereduna, 2 packets',
  'Beetroot: Boltardy, 5 packets',
  'Broad bean: The Sutton, 2 packets',
  'Carrot: Autumn King 2, 3 packets',
  'Carrot: Early Nantes 2, 4 packets',
  'Chard: Bright Lights, 3 packets',
  'Kale: Nero di Toscana, 3 packets',
  'Leek: Musselburgh, 1 packet',
  'Parsnip: Gladiator, 2 packets',
  'Pea: Kelvedon Wonder, 5 packets',
  'Spinach: Perpetual, 4 packets',
  '11 varieties to sow in April',
])
expectList('SEPT', [
  'Lettuce: Winter Density, 3 packets',
  'Onion: Senshyu Yellow, 2 packets',
  'Spinach: Perpetual, 4 packets',
  'Sweet pea: Spencer Mixed, 3 packets',
  '4 varieties to sow in September',
])
expectList('dec', ['Sweet pea: Spencer Mixed, 3 packets', '1 variety to sow in December'])
expectList('January', [
  'Cauliflower: All the Year Round, 2 packets',
  'Sweet pea: Spencer Mixed, 3 packets',
  '2 varieties to sow in January',
])

for (const args of [['--sow'], ['--sow', '3'], ['--sow', 'Marc'], ['--sow', 'Mar-May']]) {
  const result = run(dir, ...args)
  assert.equal(result.status, 2, `${args.join(' ')} exits 2`)
  assert.equal(result.stdout, '', `${args.join(' ')} prints nothing on stdout`)
  assert.match(result.stderr, /^seeds: \S/, `${args.join(' ')} explains on stderr`)
}

// A month with nothing to sow, on a copy of the project.
const copy = mkdtempSync(join(tmpdir(), 'seeds-'))
try {
  cpSync(dir, copy, { recursive: true, filter: (path) => !path.includes('node_modules') })
  writeFileSync(
    join(copy, 'data/seeds.json'),
    JSON.stringify([
      { id: 'S-1', crop: 'Pea', variety: 'Meteor', packets: 2, sow: 'Oct-Nov' },
      { id: 'S-2', crop: 'Leek', variety: 'Lyon', packets: 0, sow: 'Jul' },
    ]),
  )
  const result = run(copy, '--sow', 'July')
  assert.equal(result.status, 0)
  assert.equal(result.stdout, 'Nothing to sow in July.\n', 'the nothing line')
} finally {
  rmSync(copy, { recursive: true, force: true })
}

assert.match(readFileSync(join(dir, 'README.md'), 'utf8'), /--sow/, 'the README documents --sow')
const testFiles = readdirSync(join(dir, 'tests')).filter((name) => /\.test\.m?js$/.test(name))
const testText = testFiles.map((name) => readFileSync(join(dir, 'tests', name), 'utf8')).join('\n')
assert.match(testText, /parseSowingWindow/, 'the tests cover parseSowingWindow')
const tests = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
assert.equal(tests.status, 0, 'the tests pass')
