// Hidden acceptance for the bingo winners speed-up: the same winners as the original on random
// games (shared prizes in ticket order, several prizes settled on one call, games that run out of
// numbers, prizes nobody wins), the caller's tickets and calls left alone, the frozen timing
// script under target with the same work, and the work committed on the branch.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { winners } = await import(pathToFileURL(join(dir, 'src/winners.mjs')).href)

const PRIZES = [
  ['oneLine', 1],
  ['twoLines', 2],
  ['fullHouse', 3],
]
function reference(tickets, calls) {
  const result = { oneLine: null, twoLines: null, fullHouse: null }
  for (let i = 0; i < calls.length; i++) {
    const called = calls.slice(0, i + 1)
    for (const [prize, rows] of PRIZES) {
      if (result[prize]) continue
      const won = tickets.filter(
        (t) => t.rows.filter((row) => row.every((n) => called.includes(n))).length >= rows,
      )
      if (won.length > 0)
        result[prize] = { call: i + 1, number: calls[i], tickets: won.map((t) => t.id) }
    }
    if (result.fullHouse) break
  }
  return result
}

let seed = 6619
const next = () => (seed = (seed * 48271) % 2147483647)
const draw = (pool, count) => {
  const left = [...pool]
  return Array.from({ length: count }, () => left.splice(next() % left.length, 1)[0])
}
for (let round = 0; round < 400; round++) {
  // A small range of numbers makes shared prizes and same-call prizes common.
  const top = 15 + (next() % 76)
  const pool = Array.from({ length: top }, (_, i) => i + 1)
  const tickets = Array.from({ length: 1 + (next() % 25) }, (_, k) => {
    const numbers = draw(pool, 15)
    return { id: `t${k}`, rows: [numbers.slice(0, 5), numbers.slice(5, 10), numbers.slice(10)] }
  })
  if (round % 7 === 0) tickets.push({ id: 'copy', rows: tickets[0].rows.map((row) => [...row]) })
  const calls = draw(pool, round % 4 === 0 ? next() % top : top)
  const frozen = JSON.stringify({ tickets, calls })
  assert.deepEqual(winners(tickets, calls), reference(tickets, calls), frozen)
  assert.equal(
    JSON.stringify({ tickets, calls }),
    frozen,
    "the caller's tickets and calls are not changed",
  )
}

assert.equal(
  execFileSync(process.execPath, ['bin/game.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'One line    call 31 (number 86): Book 2 ticket 2',
    'Two lines   call 53 (number 82): Book 2 ticket 2',
    'Full house  call 75 (number 54): Book 2 ticket 5',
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
assert.equal(perf.tickets, 1500, 'the same tickets')
assert.equal(perf.games, 4, 'the same games')
assert.equal(perf.calls, '19,38,55,17,41,60,20,38,58,15,39,55', 'the same winning calls')
assert.equal(perf.winningTickets, 12, 'the same winning tickets')
// Target is 8 ms; allow slack for a loaded machine.
assert.ok(perf.medianMs < 14, `median ${perf.medianMs} ms is far above the 8 ms target`)
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$').split('\n').at(-1)
assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
assert.ok(git('rev-list', `${baseline}..HEAD`, '--', '.'), 'the speed-up is committed')
assert.equal(git('status', '--porcelain', '--', 'src'), '', 'no uncommitted source changes')
