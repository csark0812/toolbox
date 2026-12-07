// Times clashes() on a year of bookings. Prints one JSON line.
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { clashes } from '../src/clashes.mjs'
import { makeBookings } from './data.mjs'
const bookings = makeBookings()
const fingerprint = (out) => JSON.stringify(out)
const expected = fingerprint(clashes(bookings))
const RUNS = 7
const timings = []
let errors = 0
let out = []
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = clashes(bookings)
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
    work: bookings.length,
    clashes: out.length,
    sha256: createHash('sha256').update(fingerprint(out)).digest('hex').slice(0, 16),
  }) + '\n',
)
