#!/usr/bin/env node
// The weekly toolbox-vs-pstack bench, end to end, on the Claude runner with an Opus judge:
// fetch the pinned pack, run both arms on a frozen held-out set, top up lost cells, judge, report.
// The report step writes agent-suites/skill-bench/results/<id>/ for the caller to commit.
//
//   node scripts/skill-bench-weekly.mjs [--taskset holdout-v12] [--repeats 4] [--workers 4] [--id <id>]
//
// Re-running a set that skills were already tuned after is tracking, not a held-out claim: the
// claim needs a set frozen before any run (docs/skill-bench.md).
import { spawnSync } from 'node:child_process'
import { HELD_OUT_SETS } from './lib/skill-bench-material.mjs'

export const PACK_ARM = 'pack:pstack@poteto-mode'

/** The newest general held-out set (holdout-vN with the largest N); design sets are separate. */
export function latestHeldOut(sets = HELD_OUT_SETS) {
  const numbered = sets
    .map((set) => ({ set, n: Number(/^holdout-v(\d+)$/.exec(set)?.[1]) }))
    .filter(({ n }) => Number.isFinite(n))
  return numbered.sort((a, b) => b.n - a.n)[0]?.set ?? 'holdout'
}

/** The commands the weekly bench runs, in order. */
export function weeklySteps({ taskset, repeats, workers, id }) {
  const shared = [
    '--taskset',
    taskset,
    '--arms',
    `full,${PACK_ARM}`,
    '--runner',
    'claude',
    '--id',
    id,
  ]
  const concurrency = workers ? ['--workers', String(workers)] : []
  return [
    ['scripts/fetch-pack.mjs', 'pstack'],
    ['scripts/skill-bench.mjs', 'run', ...shared, '--repeats', String(repeats), ...concurrency],
    ['scripts/skill-bench.mjs', 'fill', ...shared, '--repeats', String(repeats), ...concurrency],
    ['scripts/skill-bench-judge.mjs', id],
    ['scripts/skill-bench-report.mjs', id, PACK_ARM],
  ]
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const option = (name, fallback) => {
    const index = args.indexOf(`--${name}`)
    return index === -1 ? fallback : args[index + 1]
  }
  const taskset = option('taskset', latestHeldOut())
  const id = option('id', `weekly-${new Date().toISOString().slice(0, 10)}-${taskset}`)
  const steps = weeklySteps({
    taskset,
    repeats: Number(option('repeats', 4)),
    workers: option('workers'),
    id,
  })
  for (const step of steps) {
    console.log(`\n$ node ${step.join(' ')}`)
    const result = spawnSync(process.execPath, step, {
      stdio: 'inherit',
      // Codex is unavailable, so the judge is Opus, labelled same-family in the report.
      env: { ...process.env, SKILL_BENCH_JUDGE: process.env.SKILL_BENCH_JUDGE ?? 'claude' },
    })
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
  console.log(`\nWeekly bench ${id} done. Commit agent-suites/skill-bench/results/${id}/.`)
}
