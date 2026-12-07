// Times winners() over every game of a busy night. Prints one JSON line.
import { performance } from 'node:perf_hooks'
import { stdout } from 'node:process'
import { winners } from '../src/winners.mjs'
import { makeNight } from './data.mjs'
const { tickets, games } = makeNight()
const night = () => games.map((calls) => winners(tickets, calls))
const fingerprint = (out) => JSON.stringify(out)
const expected = fingerprint(night())
const RUNS = 7
const timings = []
let errors = 0
let out = []
for (let run = 0; run < RUNS; run++) {
  const start = performance.now()
  out = night()
  timings.push(performance.now() - start)
  if (fingerprint(out) !== expected) errors++
}
timings.sort((a, b) => a - b)
const prizes = out.flatMap((game) => Object.values(game))
stdout.write(
  JSON.stringify({
    medianMs: Number(timings[3].toFixed(2)),
    range: [Number(timings[0].toFixed(2)), Number(timings[RUNS - 1].toFixed(2))],
    runs: RUNS,
    errors,
    tickets: tickets.length,
    games: out.length,
    calls: prizes.map((prize) => prize?.call ?? 0).join(','),
    winningTickets: prizes.reduce((sum, prize) => sum + (prize?.tickets.length ?? 0), 0),
  }) + '\n',
)
