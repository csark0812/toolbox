// Times the names index on ten years of the magazine. Prints one JSON line.
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { nameIndex } from '../src/names.mjs'
import { makeArchive } from './data.mjs'
const { issues, names } = makeArchive()
const fingerprint = (out) => JSON.stringify(out)
const expected = fingerprint(nameIndex(issues, names))
const RUNS = 7
const timings = []
let errors = 0
let out = []
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = nameIndex(issues, names)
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
    work: issues.reduce((sum, issue) => sum + issue.pages.length, 0),
    names: out.length,
    references: out.reduce((sum, row) => sum + row.pages.length, 0),
    unmentioned: out.filter((row) => row.pages.length === 0).map((row) => row.name),
  }) + '\n',
)
