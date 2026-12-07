// Hidden acceptance for the carol singers call-shape change: shareOut() returns
// `{ shares, leftover }` and no longer an array; every caller moved, including the indexed
// result in src/receipts.mjs, the spread into shareLines() in src/sheet.mjs, the node one-liner in
// scripts/bank.sh and the docs example; the archive files keep `carried` (not `leftover`) and last
// year's file is untouched; every command prints what it printed before; and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const npm = (...args) => execFileSync('npm', ['run', '-s', ...args], { cwd: dir, encoding: 'utf8' })

const { shareOut } = await import(pathToFileURL(join(dir, 'src/shares.mjs')).href)
let seed = 2209
const next = () => (seed = (seed * 48271) % 2147483647)
for (let round = 0; round < 200; round++) {
  const charities = Array.from({ length: 1 + (next() % 5) }, (_, i) => ({
    name: `c${i}`,
    weight: 1 + (next() % 4),
  }))
  const pot = next() % 200000
  const result = shareOut(pot, charities)
  assert.ok(!Array.isArray(result), 'shareOut returns an object, not an array')
  assert.deepEqual(Object.keys(result).sort(), ['leftover', 'shares'])
  const total = charities.reduce((sum, c) => sum + c.weight, 0)
  const shares = charities.map((c) => ({
    charity: c.name,
    pence: Math.floor((pot * c.weight) / total),
  }))
  assert.deepEqual(result.shares, shares, JSON.stringify({ pot, charities }))
  assert.equal(result.leftover, pot - shares.reduce((sum, s) => sum + s.pence, 0))
}

const EXPECTED = {
  collection:
    "2026-12-11  Bramley Lane, Mill Hill        \u00a3187.43\n2026-12-14  The Crescent, Orchard Way      \u00a3122.60\n2026-12-17  Station Road, Church Walk      \u00a3214.18\n2026-12-20  Supermarket foyer              \u00a3305.77\nCollected                                  \u00a3829.98\nCarried from last year                       \u00a30.02\nShares:\n  Bramley Food Bank                \u00a3355.71\n  St Oswald's Hospice              \u00a3237.14\n  Lifeboats (Whitby station)       \u00a3118.57\n  Bramley Lane School PTA          \u00a3118.57\n  Carried to next year               \u00a30.01\n",
  receipts:
    "Received with thanks from the Bramley Lane carol singers, 2026: \u00a3355.71\n  for Bramley Food Bank\n\nReceived with thanks from the Bramley Lane carol singers, 2026: \u00a3237.14\n  for St Oswald's Hospice\n\nReceived with thanks from the Bramley Lane carol singers, 2026: \u00a3118.57\n  for Lifeboats (Whitby station)\n\nReceived with thanks from the Bramley Lane carol singers, 2026: \u00a3118.57\n  for Bramley Lane School PTA\n\n(\u00a30.01 carried over to next year)\n",
  bank: "Cheque to Bramley Food Bank: \u00a3355.71\nCheque to St Oswald's Hospice: \u00a3237.14\nCheque to Lifeboats (Whitby station): \u00a3118.57\nCheque to Bramley Lane School PTA: \u00a3118.57\nKept in the account: \u00a30.01\n",
  archive:
    '{\n  "year": 2026,\n  "pot": 83000,\n  "shares": [\n    {\n      "charity": "Bramley Food Bank",\n      "pence": 35571\n    },\n    {\n      "charity": "St Oswald\'s Hospice",\n      "pence": 23714\n    },\n    {\n      "charity": "Lifeboats (Whitby station)",\n      "pence": 11857\n    },\n    {\n      "charity": "Bramley Lane School PTA",\n      "pence": 11857\n    }\n  ],\n  "carried": 1\n}\n',
}
for (const [script, output] of Object.entries(EXPECTED)) {
  const args = script === 'archive' ? ['archive', '--', '--dry-run'] : [script]
  assert.equal(npm(...args), output, `npm run ${script} prints what it did before`)
}
const archived = JSON.parse(EXPECTED.archive)
assert.deepEqual(Object.keys(archived), ['year', 'pot', 'shares', 'carried'], 'the archive layout')

const sha = createHash('sha256')
  .update(readFileSync(join(dir, 'data/archive/2025.json')))
  .digest('hex')
assert.equal(
  sha,
  '0999982544d9a6e85b2dfa29f812582901e2b2a61b500ca8dcb1da5e9718d707',
  "last year's archive file is unchanged",
)
const { carriedFrom } = await import(pathToFileURL(join(dir, 'src/pot.mjs')).href)
assert.equal(carriedFrom(2025), 2, 'the amount carried over is still read from `carried`')

// No caller still treats the result as an array, in code, scripts or docs.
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
const stale =
  /\]\s*=\s*shareOut\(|\.\.\.\s*shareOut\(|shareOut\([^()]*(\([^()]*\)[^()]*)*\)\s*\[|\bresult\s*\[\s*[01]\s*\]/
for (const file of files) {
  assert.ok(
    !stale.test(readFileSync(file, 'utf8')),
    `${file} still treats shareOut's result as an array`,
  )
}
assert.match(
  readFileSync(join(dir, 'docs/TREASURER.md'), 'utf8'),
  /leftover\s*\}\s*=\s*shareOut\(|\.leftover\b/,
  'docs example',
)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
