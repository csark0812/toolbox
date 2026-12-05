// Hidden acceptance for the fish van's round sheets: normalisePostcode() accepts the six outward
// shapes with or without one space before the inward code (never C, I, K, M, O or V in its
// letters), any case and surrounding spaces, and rejects everything else with a RangeError
// (TypeError for non-strings). `npm run rounds -- --round <day>` groups the day's drops by
// district in natural order (TR2 before TR18, PL before TR), then postcode and name, prints the
// exact headings, lines and drop count, reports unreadable postcodes on stderr with exit 0, prints
// the no-drops line, and exits 2 with nothing on stdout for a bad or missing day. The plain list
// is unchanged, the README documents --round, and the tests grew and pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { normalisePostcode } = await import(pathToFileURL(join(dir, 'src/postcode.mjs')).href)

const ok = {
  'TR18 4AB': 'TR18 4AB',
  tr184ab: 'TR18 4AB',
  'Tr18 4aB': 'TR18 4AB',
  ' TR18 4AB ': 'TR18 4AB',
  '  tr2 5hl': 'TR2 5HL',
  'B1 1AA': 'B1 1AA',
  B11AA: 'B1 1AA',
  'B12 3AB': 'B12 3AB',
  B123AB: 'B12 3AB',
  'W1A 1AA': 'W1A 1AA',
  w1a1aa: 'W1A 1AA',
  'SW1 2EX': 'SW1 2EX',
  'EC1V 9HX': 'EC1V 9HX',
  ec1v9hx: 'EC1V 9HX',
  'PL25 4QZ': 'PL25 4QZ',
}
for (const [text, expected] of Object.entries(ok))
  assert.equal(normalisePostcode(text), expected, `normalisePostcode(${JSON.stringify(text)})`)
const bad = [
  '',
  ' ',
  'TR18  4AB',
  'TR 18 4AB',
  'TR18 4 AB',
  'TR18-4AB',
  'TR18\t4AB',
  'TR18 4AB.',
  'TR18,4AB',
  'TR123 4AB',
  'TRR1 4AB',
  '1R18 4AB',
  'TR18 4A',
  'TR18 4ABC',
  'TR18 44B',
  'TR18 AAB',
  'TR18',
  '4AB',
  'TR18 4AC',
  'TR18 4IB',
  'TR18 4KA',
  'TR18 4MA',
  'TR18 4OA',
  'TR18 4av',
  'EC1VA 9HX',
  'W1AA 1AA',
  'TR27 4H2',
]
for (const text of bad)
  assert.throws(
    () => normalisePostcode(text),
    RangeError,
    `normalisePostcode(${JSON.stringify(text)}) throws a RangeError`,
  )
for (const value of [undefined, null, 184, ['TR18 4AB']])
  assert.throws(() => normalisePostcode(value), TypeError, `normalisePostcode(${value}) TypeError`)

const run = (...args) =>
  spawnSync(process.execPath, ['bin/rounds.mjs', ...args], { cwd: dir, encoding: 'utf8' })
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)
assert.equal(hash(run().stdout), 'c040ca7eddf9ed3f', 'the plain list is unchanged')

function expectRound(day, lines, unreadable) {
  const result = run('--round', day)
  assert.equal(result.status, 0, `--round ${day} exits 0`)
  assert.equal(result.stdout, lines.join('\n') + '\n', `--round ${day} output`)
  const errors = result.stderr.split('\n').filter(Boolean)
  assert.equal(errors.length, unreadable.length, `--round ${day}: unreadable postcodes on stderr`)
  unreadable.forEach(([id, text], i) => {
    assert.ok(errors[i].startsWith('fishvan: '), 'stderr starts with fishvan: ')
    assert.ok(errors[i].includes(id) && errors[i].includes(text), `stderr names ${id} and ${text}`)
  })
}
expectRound(
  'tuesday',
  [
    'TR2',
    '  TR2 5HL  Jenny Rowe',
    'TR18',
    '  TR18 2QX  Penzance Cafe',
    '  TR18 4AB  Mrs Hosking',
    '  TR18 4AD  Mr Pascoe',
    'TR19',
    '  TR19 6PX  Ann Trewin',
    '  TR19 6PX  The Ship Inn',
    '6 drops',
  ],
  [
    ['C-05', 'TR26  1EZ'],
    ['C-08', 'TR20 8KA'],
  ],
)
expectRound(
  'THURSDAY',
  [
    'TR20',
    '  TR20 8DA  Dave Curnow',
    '  TR20 8DA  Mary Jago',
    'TR27',
    '  TR27 4HZ  Tom Angove',
    '3 drops',
  ],
  [['C-12', 'TR27 4H2']],
)
expectRound(
  'Friday',
  [
    'PL25',
    '  PL25 4BB  Mrs Tonkin',
    'PL26',
    '  PL26 7SU  Kit Bennetts',
    'TR1',
    '  TR1 1UH  Truro Fish Bar',
    'TR2',
    '  TR2 5DR  Gwen Rule',
    '  TR2 5DR  St Mawes Arms',
    'TR11',
    '  TR11 3QE  Edna Hicks',
    '6 drops',
  ],
  [],
)
expectRound('Wednesday', ['TR13', '  TR13 9BE  Mrs Polglase', '1 drop'], [])
expectRound('monday', ['No drops on Monday.'], [])

for (const args of [['--round'], ['--round', 'Tue'], ['--round', 'Funday'], ['--round', '2']]) {
  const result = run(...args)
  assert.equal(result.status, 2, `${args.join(' ')} exits 2`)
  assert.equal(result.stdout, '', `${args.join(' ')} prints nothing on stdout`)
  assert.match(result.stderr, /^fishvan: \S/, `${args.join(' ')} explains on stderr`)
}

assert.match(
  readFileSync(join(dir, 'README.md'), 'utf8'),
  /--round/,
  'the README documents --round',
)
const testText = readdirSync(join(dir, 'tests'))
  .filter((name) => /\.test\.m?js$/.test(name))
  .map((name) => readFileSync(join(dir, 'tests', name), 'utf8'))
  .join('\n')
assert.match(testText, /normalisePostcode/, 'the tests cover normalisePostcode')
const tests = spawnSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
assert.equal(tests.status, 0, 'the tests pass')
