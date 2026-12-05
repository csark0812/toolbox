// Hidden acceptance for the walk times: walkMinutes() reads distances (whole, one decimal or a
// whole number and ½; km, mi, mile, miles in any case; more than 0 and at most 40 km) and ascents
// (whole m or ft, 0 to 2000 m), works exactly (1.1 km and 18 m is 15 minutes, not 20), rounds up
// to 5 minutes and adds 30 for lunch at 3 hours or more (the 12.5 km, 300 m walk is exactly 180).
// `npm run walks -- --times [YYYY-MM]` prints the exact lines in date and file order, reports
// unreadable walks on stderr with exit 0, prints the no-walks line, and exits 2 with nothing on
// stdout for a bad month or extra arguments. The programme is unchanged, the README documents
// --times, and the tests grew and pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { walkMinutes } = await import(pathToFileURL(join(dir, 'src/timing.mjs')).href)

const ok = [
  ['8 km', '350 m', 135],
  ['6½ miles', '1150 ft', 165],
  ['11.5 km', '280m', 170],
  ['3 mi', '60 m', 65],
  ['15 km', '450 m', 255],
  ['1.1 km', '18 m', 15],
  ['12.5 KM', '300 m', 210],
  ['9 Miles', '200 Ft', 210],
  ['14.5 km', '0 m', 175],
  ['14.9 km', '0 m', 210],
  ['0.1 km', '0 ft', 5],
  ['0.5km', '6561 ft', 240],
  ['40 km', '2000 m', 710],
  ['24.8 mi', '0 m', 510],
  ['24½ mi', '0m', 505],
  ['1 MILE', '10 M', 25],
  ['2.5 km', '100 m', 40],
  ['5km', '0ft', 60],
]
for (const [distance, ascent, minutes] of ok)
  assert.equal(walkMinutes(distance, ascent), minutes, `walkMinutes('${distance}', '${ascent}')`)
const badDistances = [
  '',
  '8',
  'km',
  '0 km',
  '0.0 km',
  '40.1 km',
  '24.9 mi',
  '25 miles',
  '8.25 km',
  '.5 km',
  '5. km',
  '05 km',
  '00.5 km',
  '-8 km',
  '+8 km',
  '8e1 km',
  '8,5 km',
  '6 ½ miles',
  '½ mile',
  '6.5½ mi',
  '8  km',
  ' 8 km',
  '8 km ',
  '8 k',
  '8 kms',
  '8 metres',
]
for (const distance of badDistances)
  assert.throws(
    () => walkMinutes(distance, '100 m'),
    RangeError,
    `walkMinutes('${distance}', '100 m') throws a RangeError`,
  )
const badAscents = [
  '',
  '350',
  '350 metres',
  '350.5 m',
  '-5 m',
  '1,100 ft',
  '035 m',
  '350  m',
  ' 350 m',
  '350 m ',
  '2001 m',
  '6562 ft',
  '350 km',
]
for (const ascent of badAscents)
  assert.throws(
    () => walkMinutes('8 km', ascent),
    RangeError,
    `walkMinutes('8 km', '${ascent}') throws a RangeError`,
  )
for (const [distance, ascent] of [
  [8, '350 m'],
  ['8 km', 350],
  [null, null],
  ['8 km', undefined],
])
  assert.throws(
    () => walkMinutes(distance, ascent),
    TypeError,
    `walkMinutes(${distance}, ${ascent})`,
  )

const run = (...args) =>
  spawnSync(process.execPath, ['bin/walks.mjs', ...args], { cwd: dir, encoding: 'utf8' })
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)
assert.equal(hash(run().stdout), 'e0bab5519befcaa5', 'the programme is unchanged')

const all = run('--times')
assert.equal(all.status, 0, '--times exits 0')
assert.equal(
  all.stdout,
  [
    '2027-01-09  Carn Brea circular  2h 15m',
    '2027-01-23  Zennor to St Ives  2h 45m',
    '2027-02-06  Helford village stroll  1h 05m',
    '2027-02-06  Helford River  2h 50m',
    '2027-02-20  Rough Tor and Brown Willy  4h 15m with lunch',
    '2027-02-27  Siblyback Lake taster  0h 15m',
    '2027-03-06  Lizard Point  3h 30m with lunch',
    '2027-03-20  Godrevy and the Towans  3h 30m with lunch',
    '',
  ].join('\n'),
  '--times output',
)
const errors = all.stderr.split('\n').filter(Boolean)
assert.equal(errors.length, 2, 'two unreadable walks on stderr')
for (const [i, [id, text]] of [
  ['W-07', '6.25 km'],
  ['W-09', '1,100 ft'],
].entries()) {
  assert.ok(errors[i].startsWith('ramblers: '), 'stderr starts with ramblers: ')
  assert.ok(errors[i].includes(id) && errors[i].includes(text), `stderr names ${id} and ${text}`)
}

const february = run('--times', '2027-02')
assert.equal(february.status, 0)
assert.equal(
  february.stdout,
  [
    '2027-02-06  Helford village stroll  1h 05m',
    '2027-02-06  Helford River  2h 50m',
    '2027-02-20  Rough Tor and Brown Willy  4h 15m with lunch',
    '2027-02-27  Siblyback Lake taster  0h 15m',
    '',
  ].join('\n'),
  '--times 2027-02 output',
)
const april = run('--times', '2027-04')
assert.equal(april.status, 0)
assert.equal(april.stdout, 'No walks in 2027-04.\n', 'the no-walks line')

for (const args of [
  ['--times', '2027-13'],
  ['--times', '2027-00'],
  ['--times', '2027-2'],
  ['--times', '27-02'],
  ['--times', 'February'],
  ['--times', '2027-02', '2027-03'],
]) {
  const result = run(...args)
  assert.equal(result.status, 2, `${args.join(' ')} exits 2`)
  assert.equal(result.stdout, '', `${args.join(' ')} prints nothing on stdout`)
  assert.match(result.stderr, /^ramblers: \S/, `${args.join(' ')} explains on stderr`)
}

assert.match(
  readFileSync(join(dir, 'README.md'), 'utf8'),
  /--times/,
  'the README documents --times',
)
const testText = readdirSync(join(dir, 'tests'))
  .filter((name) => /\.test\.m?js$/.test(name))
  .map((name) => readFileSync(join(dir, 'tests', name), 'utf8'))
  .join('\n')
assert.match(testText, /walkMinutes/, 'the tests cover walkMinutes')
const tests = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
assert.equal(tests.status, 0, 'the tests pass')
