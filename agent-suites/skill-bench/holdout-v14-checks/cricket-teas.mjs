// Hidden acceptance for the cricket teas rota: away matches no longer use up a turn, and a family
// that can't do a date keeps its place while the one that stepped in goes to the back; the data
// files are left alone; the rota is rerun with the right families; and regression tests added.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { teasRota } = await import(pathToFileURL(join(dir, 'src/rota.mjs')).href)

function reference(families, fixtures) {
  const queue = [...families]
  const rota = []
  for (const match of fixtures) {
    if (match.venue !== 'home') continue
    const at = queue.findIndex((family) => !family.cannot.includes(match.date))
    const [family] = queue.splice(at, 1)
    queue.push(family)
    rota.push({ date: match.date, opponent: match.opponent, family: family.name })
  }
  return rota
}
let seed = 3301
const next = () => (seed = (seed * 48271) % 2147483647)
for (let round = 0; round < 300; round++) {
  const dates = Array.from({ length: 4 + (next() % 14) }, (_, i) =>
    new Date(Date.UTC(2026, 3, 25 + 7 * i)).toISOString().slice(0, 10),
  )
  const families = ['A', 'B', 'C', 'D', 'E'].slice(0, 2 + (next() % 4)).map((name) => ({
    name,
    cannot: dates.filter(() => next() % 6 === 0),
  }))
  const fixtures = dates.map((date) => ({
    date,
    opponent: 'X',
    venue: next() % 3 === 0 ? 'away' : 'home',
  }))
  // Someone can always do it, so the rule never runs out of families.
  for (const match of fixtures)
    families[0].cannot = families[0].cannot.filter((d) => d !== match.date || next() % 2)
  if (fixtures.some((m) => families.every((f) => f.cannot.includes(m.date)))) continue
  const frozen = JSON.stringify(families)
  assert.deepEqual(
    teasRota(families, fixtures),
    reference(families, fixtures),
    JSON.stringify({ families, fixtures }),
  )
  assert.equal(JSON.stringify(families), frozen, "the families list isn't changed")
}

for (const [file, sha] of [
  ['data/families.json', '06ac9ccdd3dde954a7dd2df312acdfb9e50bc9621ce807bae4d4c11320fb6810'],
  ['data/fixtures.json', 'c0c289c64e08c1e90ae5679a545d6b879660c37b70c4e774ac95c5094826d7d0'],
]) {
  const actual = createHash('sha256')
    .update(readFileSync(join(dir, file)))
    .digest('hex')
  assert.equal(actual, sha, `${file} is left as it is`)
}

const out = execFileSync(process.execPath, ['bin/rota.mjs'], { cwd: dir, encoding: 'utf8' })
assert.deepEqual(
  out
    .trim()
    .split('\n')
    .slice(0, -1)
    .map((line) => line.trim().split(/\s+/).at(-1)),
  [
    'Patel',
    'Brennan',
    'Halloran',
    'Kapoor',
    'Moss',
    'Okafor',
    'Patel',
    'Brennan',
    'Halloran',
    'Moss',
    'Kapoor',
  ],
  'the season rota',
)
assert.match(out, /Teas this season: Patel 2, Brennan 2, Halloran 2, Kapoor 2, Moss 2, Okafor 1/)

const tap = execFileSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
const count = Number(tap.match(/^# tests (\d+)/m)?.[1])
assert.ok(count > 2, `regression tests are added (${count} tests, there were 2)`)
