// Hidden acceptance for the panto door check: parseTicket() in src/ticket-code.mjs reads codes in
// any case, with all hyphens or none and spaces around, returns { show, performance, seat }, and
// rejects a wrong check letter, an unpadded or out-of-range seat (000, 251), performance 0, mixed
// hyphens, an O for a 0 and the rest with a RangeError quoting the text (or a TypeError);
// `npm run door -- 3` prints the exact verdicts (the lower-case and hyphenless repeats as
// `already in`, the night 2 ticket, last year's ROB ticket and unsold seat 200 as `not sold`) and
// `15 admitted, 11 turned away`; one admission, no scan file and the exit-2 arguments behave as
// asked; `npm run sold` is unchanged; the README documents the door; tests cover it and pass.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { parseTicket } = await import(pathToFileURL(join(dir, 'src/ticket-code.mjs')).href)
assert.equal(typeof parseTicket, 'function', 'parseTicket is exported from src/ticket-code.mjs')
const value = (c) => (/[A-Z]/.test(c) ? c.charCodeAt(0) - 64 : Number(c))
const check = (seven) =>
  String.fromCharCode(65 + ([...seven].reduce((sum, c, i) => sum + (i + 1) * value(c), 0) % 26))
const code = (show, perf, seat) => `${show}-${perf}-${seat}-${check(show + perf + seat)}`

const valid = [
  ['PAN-3-042-G', 'PAN', 3, 42],
  ['pan3042g', 'PAN', 3, 42],
  [' PAN-3-042-G ', 'PAN', 3, 42],
  ['Pan-3-042-g', 'PAN', 3, 42],
  ['ROB-3-012-I', 'ROB', 3, 12],
  [code('PAN', 9, '250'), 'PAN', 9, 250],
  [code('PAN', 1, '001'), 'PAN', 1, 1],
  [code('PAN', 1, '001').replaceAll('-', '').toLowerCase(), 'PAN', 1, 1],
]
for (const [text, show, performance, seat] of valid)
  assert.deepEqual(
    { ...parseTicket(text) },
    { show, performance, seat },
    `parseTicket(${JSON.stringify(text)})`,
  )
const invalid = [
  'PAN-3-042-H',
  'PAN-3-42-G',
  `PAN-3-0042-${check('PAN30042')}`,
  'PAN3-042-G',
  'PAN-3042G',
  'PAN3042-G',
  code('PAN', 0, '042'),
  code('PAN', 3, '000'),
  code('PAN', 3, '251'),
  code('PAN', 3, '999'),
  'PA-3-042-G',
  'PANT-3-042-G',
  'PAN 3 042 G',
  'PAN--3-042-G',
  'PAN-3-1O2-N',
  'PAN-3-042-G-',
  'PAN-3-042-6',
  'PAN–3–042–G',
  'PAN-3-042-G x',
  'P4N-3-042-G',
  '',
]
for (const text of invalid)
  assert.throws(
    () => parseTicket(text),
    (error) => error instanceof RangeError && (!text || error.message.includes(text)),
    `parseTicket(${JSON.stringify(text)}) throws a RangeError quoting it`,
  )
for (const v of [3042, null, undefined, { code: 'PAN-3-042-G' }])
  assert.throws(() => parseTicket(v), TypeError, `parseTicket(${String(v)}) is a TypeError`)

const run = (cwd, script, ...args) =>
  spawnSync(process.execPath, [`bin/${script}.mjs`, ...args], { cwd, encoding: 'utf8' })
const night = run(dir, 'door', '3')
assert.equal(night.status, 0, 'door 3 exits 0')
assert.equal(
  night.stdout,
  [
    'admit  PAN-3-003-P',
    'admit  PAN-3-005-D',
    'admit  PAN-3-011-H',
    'already in  PAN-3-011-H',
    'admit  PAN-3-014-C',
    'admit  PAN-3-018-E',
    'admit  PAN-3-022-U',
    'already in  PAN-3-018-E',
    'admit  PAN-3-024-I',
    'wrong night  PAN-2-023-X',
    'not sold  ROB-3-012-I',
    'not a ticket  "PAN-3-085-A"',
    'not a ticket  "PAN-3-1O2-N"',
    'not a ticket  "PAN-3-42-G"',
    'admit  PAN-3-108-D',
    'not a ticket  "PAN-3-251-P"',
    'not a ticket  "PAN-3000-U"',
    'not a ticket  "PAN3-042-G"',
    'admit  PAN-3-035-V',
    'not sold  PAN-3-200-E',
    'admit  PAN-3-038-Q',
    'admit  PAN-3-039-X',
    'admit  PAN-3-045-B',
    'admit  PAN-3-050-Y',
    'admit  PAN-3-051-F',
    'admit  PAN-3-052-M',
    '15 admitted, 11 turned away',
    '',
  ].join('\n'),
  'the door list for performance 3',
)
const empty = run(dir, 'door', '4')
assert.equal(empty.status, 0, 'no scans exits 0')
assert.equal(empty.stdout, 'No scans for performance 4.\n', 'no scans')
for (const args of [[], ['5'], ['0'], ['three'], ['3', '4'], ['-3'], ['3.0']]) {
  const result = run(dir, 'door', ...args)
  assert.equal(result.status, 2, `door ${args.join(' ')} exits 2`)
  assert.equal(result.stdout, '', `door ${args.join(' ')} prints nothing on stdout`)
  assert.match(result.stderr, /^door: /, `door ${args.join(' ')} explains on stderr`)
}
const copy = mkdtempSync(join(tmpdir(), 'door-'))
try {
  cpSync(dir, copy, { recursive: true, filter: (path) => !path.includes('.git') })
  const sold2 = readFileSync(join(dir, 'data/sold.csv'), 'utf8')
    .split('\n')
    .find((line) => line.startsWith('PAN-2-'))
    .split(',')[0]
  writeFileSync(join(copy, 'data/scans/perf-2.txt'), `\n${sold2.toLowerCase()}\n\n`)
  assert.equal(
    run(copy, 'door', '2').stdout,
    `admit  ${sold2}\n1 admitted, 0 turned away\n`,
    'one admission, blank lines skipped',
  )
} finally {
  rmSync(copy, { recursive: true, force: true })
}
assert.equal(
  createHash('sha256').update(run(dir, 'sold').stdout).digest('hex').slice(0, 16),
  '4992f75ca1c336d3',
  'npm run sold is unchanged',
)
const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
assert.match(pkg.scripts?.door ?? '', /bin\/door\.mjs/, 'npm run door runs bin/door.mjs')
assert.match(
  readFileSync(join(dir, 'README.md'), 'utf8'),
  /npm run door/,
  'the README documents the door',
)
const tests = readdirSync(join(dir, 'tests'))
  .filter((name) => name.endsWith('.mjs'))
  .map((name) => readFileSync(join(dir, 'tests', name), 'utf8'))
  .join('\n')
assert.match(tests, /parseTicket/, 'the tests cover parseTicket')
assert.equal(spawnSync(process.execPath, ['--test'], { cwd: dir }).status, 0, 'the tests pass')
