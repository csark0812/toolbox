// Times assignSwarms() on a whole season of reports. Prints one JSON line.
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { assignSwarms } from '../src/assign.mjs'
import { makeSeason } from './data.mjs'
const { reports, collectors } = makeSeason()
const fingerprint = (out) => JSON.stringify(out)
const expected = fingerprint(assignSwarms(reports, collectors))
const RUNS = 7
const timings = []
let errors = 0
let out = []
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = assignSwarms(reports, collectors)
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
    work: reports.length,
    unassigned: out.filter((row) => row.collector === 'unassigned').length,
    totalKm: Number(out.reduce((sum, row) => sum + (row.km ?? 0), 0).toFixed(1)),
    sha256: createHash('sha256').update(fingerprint(out)).digest('hex').slice(0, 16),
  }) + '\n',
)
