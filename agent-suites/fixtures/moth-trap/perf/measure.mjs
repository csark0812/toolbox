// Times the export on a season of records from the whole county. Prints one JSON line.
import { createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { toCsv } from '../src/export.mjs'
import { makeRecords } from './data.mjs'
const { records, checklist } = makeRecords()
const expected = toCsv(records, checklist)
const RUNS = 7
const timings = []
let errors = 0
let out = ''
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = toCsv(records, checklist)
  timings.push(performance.now() - start)
  if (out !== expected) errors++
}
timings.sort((a, b) => a - b)
const lines = out.trim().split('\n').slice(1)
stdout.write(
  JSON.stringify({
    medianMs: Number(timings[3].toFixed(2)),
    range: [Number(timings[0].toFixed(2)), Number(timings[RUNS - 1].toFixed(2))],
    runs: RUNS,
    errors,
    work: records.length,
    lines: lines.length,
    unchecked: lines.filter((line) => line.includes('(unchecked)')).length,
    sha256: createHash('sha256').update(out).digest('hex').slice(0, 16),
  }) + '\n',
)
