// Hidden acceptance for the bonfire night call-shape change: ticketPrice takes one options object
// ({ age, advance, parking, concession }, the flags optional); every caller moved, including the
// spread of the card machines' CSV columns in bin/door.mjs, the `.apply` over the positional
// arrays in config/presets.json, and the node one-liner in scripts/float.sh; the card machines'
// export is untouched; every command prints what it printed before; and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const node = (file) => execFileSync(process.execPath, [file], { cwd: dir, encoding: 'utf8' })
const load = (file) => import(pathToFileURL(join(dir, file)).href)

const { ticketPrice } = await load('src/tickets.mjs')
assert.equal(ticketPrice({ age: 30 }), 800, 'an adult on the gate, flags left out')
assert.equal(ticketPrice({ age: 10 }), 400, 'a child, given as an options object')
assert.equal(ticketPrice({ age: 4, advance: true, parking: true }), 500)
assert.equal(ticketPrice({ age: 70, concession: true }), 600)
assert.equal(ticketPrice({ age: 70, advance: true, concession: true, parking: true }), 1000)
assert.equal(ticketPrice({ age: 12, concession: true, advance: true }), 300)
assert.equal(ticketPrice({ age: 16, advance: false, parking: false, concession: false }), 800)

const { familyPrice } = await load('src/family.mjs')
assert.equal(familyPrice([40, 38, 9, 2], { advance: true, parking: true }), 2200)
assert.equal(familyPrice([7, 9]), 800)
const { priceFromForm } = await load('src/online.mjs')
assert.equal(priceFromForm({ age: '67', parking: 'on', concession: 'on' }), 1000)
assert.equal(priceFromForm({ age: '12' }), 300)
assert.equal(priceFromForm({ age: '40', parking: 'off', concession: '' }), 700)

assert.equal(
  node('bin/board.mjs'),
  [
    'Adult..................... £8.00',
    'Adult, booked............. £7.00',
    'Concession................ £6.00',
    'Concession, booked........ £5.00',
    'Child (5 to 15)........... £4.00',
    'Child, booked............. £3.00',
    'Under 5................... free',
    'Under 5, booked........... free',
    'Car park, with adult...... £13.00',
    '',
  ].join('\n'),
  'the price board',
)
assert.equal(node('bin/door.mjs'), '13 tickets on the gate, £78.00\n', 'the gate takings')
assert.equal(
  execFileSync('sh', ['scripts/float.sh'], { cwd: dir, encoding: 'utf8' }),
  'Float per gate: £500.00\n',
  'the float',
)
const sha = createHash('sha256')
  .update(readFileSync(join(dir, 'data/door-sales.csv')))
  .digest('hex')
assert.equal(
  sha,
  'f35a7f298cd534ffca13b781ae417b23c5c3fa8fd771c77f797313e21c3caff6',
  "the card machines' export is unchanged",
)

// No positional call is left in code, scripts or docs.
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
const positional = /ticketPrice\s*\(\s*(\d|\.\.\.|Number\()|ticketPrice\.(apply|call|bind)\b/
for (const file of files) {
  assert.ok(
    !positional.test(readFileSync(file, 'utf8')),
    `${file} still calls ticketPrice positionally`,
  )
}
assert.match(readFileSync(join(dir, 'README.md'), 'utf8'), /ticketPrice\(\{/, 'README example')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
