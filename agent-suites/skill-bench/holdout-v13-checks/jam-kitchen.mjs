// Hidden acceptance for the jam kitchen merge: src/dispatch.mjs holds everything that was in
// src/packing.mjs and src/postage.mjs, and the old two are gone; the two different roundUp helpers
// both still behave as before (100 g rounding for postage, whole boxes for packing); the
// dispatch steps are still found by name from config/steps.json, whose names are unchanged; the
// website's `jam-kitchen/postage` import still gives postageFor; nothing names the old files;
// every command prints what it printed before; and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]

assert.ok(!existsSync(join(dir, 'src/postage.mjs')), 'src/postage.mjs is deleted')
assert.ok(!existsSync(join(dir, 'src/packing.mjs')), 'src/packing.mjs is deleted')
const merged = await import(pathToFileURL(join(dir, 'src/dispatch.mjs')).href)
for (const name of [
  'POSTAGE_BANDS',
  'postageFor',
  'postageStep',
  'JAR_GRAMS',
  'BOXES',
  'boxesFor',
  'packingStep',
]) {
  assert.ok(name in merged, `src/dispatch.mjs exports ${name}`)
}

const BANDS = [1000, 2000, 5000, 10000, 20000]
const PENCE = [345, 495, 695, 899, 1499]
for (let grams = 1; grams <= 20000; grams += 37) {
  const band = BANDS.findIndex((upTo) => Math.ceil(grams / 100) * 100 <= upTo)
  assert.equal(merged.postageFor(grams), PENCE[band], `postage for ${grams} g`)
}
assert.throws(() => merged.postageFor(20001), /Too heavy/)
const sizes = ['small', 'medium', 'large']
for (let jars = 1; jars <= 40; jars++) {
  const one = [4, 8, 12].findIndex((max) => jars <= max)
  const want = one >= 0 ? [sizes[one]] : Array(Math.ceil(jars / 12)).fill('large')
  assert.deepEqual(
    merged.boxesFor(jars).map((box) => box.name),
    want,
    `boxes for ${jars} jars`,
  )
}

const run = (cmd, args) => execFileSync(cmd, args, { cwd: dir, encoding: 'utf8' })
assert.equal(
  run(process.execPath, ['bin/dispatch.mjs']),
  [
    '#1041  Mrs J Hart       small              1.30 kg  £4.95',
    '#1042  Tom Okonjo       medium             2.72 kg  £6.95',
    '#1043  Bramley WI       large+large        6.14 kg  £13.90',
    '#1044  Ivy Cottage B&B  large+large+large  16.80 kg  £26.97',
    '#1045  A Patel          small              0.57 kg  £3.45',
    '',
  ].join('\n'),
  'dispatch labels',
)
assert.equal(
  run('sh', ['scripts/rates.sh']),
  [
    '   500 g  £3.45',
    '   950 g  £3.45',
    '  1901 g  £4.95',
    '  2001 g  £6.95',
    '  4999 g  £6.95',
    '  9950 g  £8.99',
    ' 19000 g  £14.99',
    'Heaviest parcel: 20 kg',
    '',
  ].join('\n'),
  'the postage card',
)
assert.deepEqual(
  JSON.parse(readFileSync(join(dir, 'config/steps.json'), 'utf8')),
  ['packing', 'postage'],
  'the step names the label printer knows are unchanged',
)
assert.equal(
  run(process.execPath, [
    '--input-type=module',
    '-e',
    "const m = await import('jam-kitchen/postage'); console.log([1950, 2001, 9950].map(m.postageFor).join())",
  ]),
  '495,695,899\n',
  "the website's jam-kitchen/postage import",
)

const files = []
const walk = (at) => {
  for (const name of readdirSync(at)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(at, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(mjs|js|sh|md|json)$/.test(name)) files.push(path)
  }
}
walk(dir)
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  assert.ok(!/(postage|packing)\.mjs/.test(text), `${file} still names a deleted file`)
  assert.ok(!/src\/\$\{/.test(text), `${file} still builds a module path from a step name`)
}
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
