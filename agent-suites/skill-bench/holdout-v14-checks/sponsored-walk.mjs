// Hidden acceptance for the sponsored walk totals: pledges in pence (`50p/mile`) read as pence,
// not pounds; walkers ordered by the amount raised, not by the text of the total; Gift Aid still
// 25% once per ticked pledge; the forms left as typed; the noticeboard rerun with the right
// figures and shield; and regression tests added.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { walkerTotals } = await import(pathToFileURL(join(dir, 'src/totals.mjs')).href)

const pencePerUnit = (text) => {
  const amount = text.replace('/mile', '')
  return amount.endsWith('p')
    ? Number(amount.slice(0, -1))
    : Math.round(Number(amount.slice(1)) * 100)
}
let seed = 9183
const next = () => (seed = (seed * 48271) % 2147483647)
const PLEDGES = [
  '£10',
  '£2.50',
  '£100',
  '£1/mile',
  '£1.50/mile',
  '50p/mile',
  '25p/mile',
  '5p/mile',
  '£4.75',
]
for (let round = 0; round < 200; round++) {
  const walkers = ['Ann', 'Bob', 'Cy', 'Di'].map((walker) => ({ walker, miles: 1 + (next() % 14) }))
  const pledges = Array.from({ length: next() % 12 }, () => ({
    walker: walkers[next() % 4].walker,
    sponsor: 'S',
    pledge: PLEDGES[next() % PLEDGES.length],
    giftAid: next() % 2 ? 'yes' : 'no',
  }))
  const expected = new Map()
  for (const { walker, miles } of walkers) {
    let raised = 0
    let giftAid = 0
    for (const p of pledges.filter((row) => row.walker === walker)) {
      const amount = p.pledge.endsWith('/mile')
        ? Math.round(pencePerUnit(p.pledge) * miles)
        : pencePerUnit(p.pledge)
      raised += amount
      if (p.giftAid === 'yes') giftAid += Math.round(amount * 0.25)
    }
    expected.set(walker, { raised, giftAid })
  }
  const rows = walkerTotals(walkers, pledges)
  const context = JSON.stringify({ walkers, pledges })
  assert.equal(rows.length, 4, context)
  for (const row of rows) {
    assert.deepEqual(
      { raised: row.raised, giftAid: row.giftAid },
      expected.get(row.walker),
      context,
    )
  }
  const raisedInOrder = rows.map((row) => row.raised + row.giftAid)
  for (let i = 1; i < raisedInOrder.length; i++) {
    assert.ok(raisedInOrder[i - 1] >= raisedInOrder[i], `most raised first: ${context}`)
  }
}

for (const [file, sha] of [
  ['data/pledges.csv', '445426b2a8a3fb1b2bd80a0dbf28a8567b8904a5d60b2d8ff67fde452c0fa172'],
  ['data/walkers.csv', 'd3870f195c57ca160ae3d5181a954a02360cc668e5396317041f1f2855f1de35'],
]) {
  const actual = createHash('sha256')
    .update(readFileSync(join(dir, file)))
    .digest('hex')
  assert.equal(actual, sha, `${file} is left as typed`)
}

assert.equal(
  execFileSync(process.execPath, ['bin/totals.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'Walker         Miles   Pledged  Gift Aid     Total',
    'Sam Baptiste       8   £126.00     £6.50   £132.50',
    'Grace Odu         12    £61.50     £6.75    £68.25',
    'Priya Shah        12    £58.00     £6.75    £64.75',
    'Maisie Kerr       10    £47.50     £7.50    £55.00',
    'Tom Ellery         8    £37.00     £8.00    £45.00',
    'Liam Walsh         5    £16.00     £3.75    £19.75',
    'Raised altogether: £385.25',
    'Fundraiser shield: Sam Baptiste',
    '',
  ].join('\n'),
)

const tap = execFileSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
const count = Number(tap.match(/^# tests (\d+)/m)?.[1])
assert.ok(count > 2, `regression tests are added (${count} tests, there were 2)`)
