// Times the statement on a year of payments from the whole club. Prints one JSON line.
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { statement } from '../src/statement.mjs'
import { makePayments } from './data.mjs'
const payments = makePayments()
const fingerprint = (out) => JSON.stringify(out)
const expected = fingerprint(statement(payments))
const RUNS = 7
const timings = []
let errors = 0
let out = []
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = statement(payments)
  timings.push(performance.now() - start)
  if (fingerprint(out) !== expected) errors++
}
timings.sort((a, b) => a - b)
stdout.write(
  JSON.stringify({
    medianMs: Number(timings[3].toFixed(2)),
    range: [Number(timings[0].toFixed(2)), Number(timings[RUNS - 1].toFixed(2))],
    runs: RUNS,
    errors,
    work: payments.length,
    members: out.length,
    finalPence: out.reduce((sum, row) => sum + row.balances.at(-1), 0),
    interestPence: out.reduce((sum, row) => sum + row.interest, 0),
  }) + '\n',
)
