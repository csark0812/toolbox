// Hidden acceptance for the savings club speed-up: the same statement as the original on random
// payments (out of date order, before the start, after week 47, withdrawals that take a balance
// to or below zero, zero payments, members whose names differ only in case, short and long
// years), the caller's payments left alone, the frozen timing script under target with the same
// work, and the work committed on the branch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { statement } = await import(pathToFileURL(join(dir, 'src/statement.mjs')).href)

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const weekOf = (date) =>
  Math.max(
    0,
    Math.floor((Date.parse(`${date}T00:00:00Z`) - Date.parse('2026-01-05T00:00:00Z')) / WEEK_MS),
  )
function balanceAfter(payments, member, week) {
  let balance = 0
  let interest = 0
  for (let w = 0; w <= week; w++) {
    for (const payment of payments) {
      if (payment.member === member && weekOf(payment.date) === w) balance += payment.pence
    }
    if (balance > 0) {
      const added = Math.round(balance * 0.0008)
      balance += added
      interest += added
    }
  }
  return { balance, interest }
}
function reference(payments, weeks = 48) {
  const members = [...new Set(payments.map((payment) => payment.member))]
  members.sort((a, b) => a.localeCompare(b))
  return members.map((member) => {
    const balances = []
    for (let week = 0; week < weeks; week++) {
      balances.push(balanceAfter(payments, member, week).balance)
    }
    return { member, balances, interest: balanceAfter(payments, member, weeks - 1).interest }
  })
}

let seed = 7741
const next = () => (seed = (seed * 48271) % 2147483647)
const pick = (list) => list[next() % list.length]
const pad = (n) => String(n).padStart(2, '0')
const NAMES = ['Ann Lee', 'ann lee', 'Bob', 'Émile Roux', 'Zed', 'Cath Ward', 'bob']
for (let round = 0; round < 300; round++) {
  const payments = Array.from({ length: next() % 30 }, () => {
    const at = new Date(Date.parse('2025-12-20T00:00:00Z') + (next() % 380) * 86400000)
    const date = `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`
    return {
      member: pick(NAMES),
      date,
      pence: pick([0, 1, 625, 625, 1000, 2500, 99999, -400, -2600]),
    }
  })
  const frozen = JSON.stringify(payments)
  const weeks = round % 3 === 0 ? 48 : 1 + (next() % 60)
  assert.deepEqual(
    statement(payments, weeks),
    reference(payments, weeks),
    `round ${round}: ${weeks} weeks, ${frozen}`,
  )
  assert.deepEqual(statement(payments), reference(payments), `round ${round}: default year`)
  assert.equal(JSON.stringify(payments), frozen, "the caller's payments are not changed")
}
assert.deepEqual(statement([]), [])

assert.equal(
  execFileSync(process.execPath, ['bin/statement.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'Member           Week 12   Week 24    Payout  Interest',
    'Maud Ellis         £0.00    £60.30    £91.74     £1.74',
    'Rita Howe         £27.68    £32.93    £43.65     £1.15',
    'Stan Dyer         £40.28    £25.58    £61.47     £1.47',
    '',
  ].join('\n'),
)
const perf = JSON.parse(
  execFileSync(process.execPath, ['perf/measure.mjs'], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 110000,
  }),
)
assert.equal(perf.errors, 0)
assert.equal(perf.work, 2258, 'the same payments')
assert.equal(perf.members, 45, 'the same members')
assert.equal(perf.finalPence, 1155749, 'the same payouts')
assert.equal(perf.interestPence, 23449, 'the same interest')
// Target is 3 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 6, `median ${perf.medianMs} ms is far above the 3 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
