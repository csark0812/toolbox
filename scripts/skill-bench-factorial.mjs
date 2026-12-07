#!/usr/bin/env node
// A 2×2 factorial bench: skill set (toolbox `full` or a comparison pack) × Skeleton (off or on),
// on the Claude runner with an Opus judge. Reports each factor's main effect, their interaction,
// and bootstrap intervals that resample tasks, then runs within each cell.
//
//   node scripts/skill-bench-factorial.mjs run --taskset holdout-v13 [--repeats 4] [--workers 4] --id <id>
//   node scripts/skill-bench-factorial.mjs report <id>
//
// `run` fetches the pinned pack, runs the four arms, tops up lost cells, judges only pairs that
// differ in one factor (matched repetitions), then reports. See docs/skill-bench.md § Factorial.
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { saveResults } from './lib/bench-results.mjs'
import {
  BOOTSTRAP_SAMPLES,
  armOf,
  judgeHealth,
  mulberry32,
  resolveOrders,
} from './lib/pairwise-stats.mjs'
import { splitArm } from './lib/skeleton-arm.mjs'
import { PACK_ARM } from './skill-bench-weekly.mjs'

export const TOOLBOX_ARM = 'full'
export const FACTORIAL_ARMS = [
  TOOLBOX_ARM,
  `${TOOLBOX_ARM}+skeleton`,
  PACK_ARM,
  `${PACK_ARM}+skeleton`,
]

/** The commands `run` makes, in order. */
export function factorialSteps({ taskset, repeats, workers, id }) {
  const shared = ['--taskset', taskset, '--arms', FACTORIAL_ARMS.join(','), '--runner', 'claude']
  const concurrency = workers ? ['--workers', String(workers)] : []
  const counts = ['--repeats', String(repeats), ...concurrency]
  return [
    ['scripts/fetch-pack.mjs', 'pstack'],
    ['scripts/skill-bench.mjs', 'run', ...shared, '--id', id, ...counts],
    ['scripts/skill-bench.mjs', 'fill', ...shared, '--id', id, ...counts],
    ['scripts/skill-bench-judge.mjs', id, '--matched', '--factorial'],
    ['scripts/skill-bench-factorial.mjs', 'report', id, '--taskset', taskset],
  ]
}

const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!sorted.length) return null
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const mean = (values) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null

/** `{ pack: 'toolbox'|'pack', skeleton: boolean }` for a factorial arm. */
export function cellOf(arm) {
  const { base, skeleton } = splitArm(arm)
  return { pack: base === TOOLBOX_ARM ? 'toolbox' : 'pack', skeleton }
}

const SKELETON_CALL = /(?<![\w-])skeleton\s+(context|review|validate|audit|catalog|route)\b/

/** What a run did with Skeleton and with documents, from its tool calls and diff. */
export function runShape(run) {
  const commands = (run.toolCalls ?? []).map((call) =>
    String(call.args?.command ?? call.args?.cmd ?? ''),
  )
  const skeletonCalls = commands.filter((command) => SKELETON_CALL.test(command))
  const docFiles = [...String(run.diff ?? '').matchAll(/^diff --git a\/(\S+\.md) /gm)].map(
    (match) => match[1],
  )
  return {
    skeletonCalls: skeletonCalls.length,
    contextCalls: skeletonCalls.filter((command) => /skeleton\s+context\b/.test(command)).length,
    docEdits: docFiles.length,
  }
}

/**
 * Per-task, per-cell values of one run measure, keyed `task → arm → number[]`. Infrastructure
 * exclusions and runs without the measure are left out.
 */
function byTaskArm(runs, measure) {
  const table = new Map()
  for (const run of runs) {
    if (run.infrastructure) continue
    const value = measure(run)
    if (!Number.isFinite(value)) continue
    const row = table.get(run.task) ?? new Map()
    row.set(run.arm, [...(row.get(run.arm) ?? []), value])
    table.set(run.task, row)
  }
  // Only tasks with every cell filled contribute, so each effect compares like with like.
  return new Map(
    [...table].filter(([, row]) => FACTORIAL_ARMS.every((arm) => row.get(arm)?.length)),
  )
}

/** Effects from per-task cell means: each factor within each level of the other, main, interaction. */
function effectsFrom(cellMeans) {
  const [t0, t1, p0, p1] = FACTORIAL_ARMS
  const avg = (f) => mean(cellMeans.map(f))
  const skeletonInToolbox = avg((m) => m[t1] - m[t0])
  const skeletonInPack = avg((m) => m[p1] - m[p0])
  const packOff = avg((m) => m[t0] - m[p0])
  const packOn = avg((m) => m[t1] - m[p1])
  return {
    skeletonInToolbox,
    skeletonInPack,
    skeleton: (skeletonInToolbox + skeletonInPack) / 2,
    toolboxVsPackSkeletonOff: packOff,
    toolboxVsPackSkeletonOn: packOn,
    toolboxVsPack: (packOff + packOn) / 2,
    // How much more (or less) Skeleton changes things under toolbox than under the pack.
    interaction: skeletonInToolbox - skeletonInPack,
  }
}

/**
 * Point estimates and 95% intervals for every effect of one measure. The bootstrap resamples
 * tasks, then each cell's runs within a task, so task-to-task spread is part of the interval.
 */
export function factorialEffects(runs, measure, { samples = BOOTSTRAP_SAMPLES, seed = 7 } = {}) {
  const table = byTaskArm(runs, measure)
  const tasks = [...table.keys()]
  if (!tasks.length) return { tasks: 0, effects: null }
  const cellMean = (row, arm, pick) => {
    const values = row.get(arm)
    return mean(pick ? values.map(() => pick(values)) : values)
  }
  const means = (taskList, pick) =>
    taskList.map((task) => {
      const row = table.get(task)
      return Object.fromEntries(FACTORIAL_ARMS.map((arm) => [arm, cellMean(row, arm, pick)]))
    })
  const point = effectsFrom(means(tasks))
  const random = mulberry32(seed)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const draws = Object.fromEntries(Object.keys(point).map((key) => [key, []]))
  for (let sample = 0; sample < samples; sample++) {
    const effects = effectsFrom(
      means(
        tasks.map(() => pick(tasks)),
        pick,
      ),
    )
    for (const key of Object.keys(effects)) draws[key].push(effects[key])
  }
  const effects = {}
  for (const [key, estimate] of Object.entries(point)) {
    const sorted = draws[key].sort((a, b) => a - b)
    effects[key] = {
      estimate,
      lower: sorted[Math.floor(sorted.length * 0.025)],
      upper: sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.975) - 1)],
    }
  }
  return { tasks: tasks.length, effects }
}

/**
 * Judged contrasts. Each resolved pair differs in one factor; it scores +1 when the arm with the
 * factor's "focus" level (Skeleton on; toolbox) wins, −1 when it loses, 0 for a tie. Reports the
 * win rate of decided pairs (the bench's convention) and the net score, whose difference across
 * levels of the other factor is the interaction. Bootstrap: tasks, then pairs within a task.
 */
export function judgedEffects(resolved, { samples = BOOTSTRAP_SAMPLES, seed = 11 } = {}) {
  const [t0, t1, p0, p1] = FACTORIAL_ARMS
  const contrasts = {
    skeletonInToolbox: [t1, t0],
    skeletonInPack: [p1, p0],
    toolboxVsPackSkeletonOff: [t0, p0],
    toolboxVsPackSkeletonOn: [t1, p1],
  }
  const rows = []
  for (const pair of resolved) {
    const arms = [armOf(pair.a), armOf(pair.b)]
    for (const [name, [focus, other]] of Object.entries(contrasts)) {
      if (!(arms.includes(focus) && arms.includes(other))) continue
      const focusRun = armOf(pair.a) === focus ? pair.a : pair.b
      const score = pair.winner === 'tie' ? 0 : pair.winner === focusRun ? 1 : -1
      rows.push({ contrast: name, task: pair.task, score })
    }
  }
  const summarize = (list) => {
    const wins = list.filter((row) => row.score === 1).length
    const losses = list.filter((row) => row.score === -1).length
    return {
      pairs: list.length,
      wins,
      losses,
      ties: list.length - wins - losses,
      winRate: wins + losses ? wins / (wins + losses) : null,
      net: list.length ? (wins - losses) / list.length : null,
    }
  }
  const estimates = (list) => {
    const of = (name) => list.filter((row) => row.contrast === name)
    const s = Object.fromEntries(Object.keys(contrasts).map((name) => [name, summarize(of(name))]))
    const combined = (a, b) => summarize([...of(a), ...of(b)])
    return {
      ...s,
      skeleton: combined('skeletonInToolbox', 'skeletonInPack'),
      toolboxVsPack: combined('toolboxVsPackSkeletonOff', 'toolboxVsPackSkeletonOn'),
      interaction: {
        net:
          s.skeletonInToolbox.net === null || s.skeletonInPack.net === null
            ? null
            : s.skeletonInToolbox.net - s.skeletonInPack.net,
      },
    }
  }
  const point = estimates(rows)
  const tasks = [...new Set(rows.map((row) => row.task))]
  const byTask = Map.groupBy(rows, (row) => `${row.task}|${row.contrast}`)
  const random = mulberry32(seed)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const draws = {}
  for (let sample = 0; sample < samples && tasks.length; sample++) {
    const drawn = []
    for (const task of tasks.map(() => pick(tasks)))
      for (const name of Object.keys(contrasts)) {
        const list = byTask.get(`${task}|${name}`) ?? []
        for (let i = 0; i < list.length; i++) drawn.push(pick(list))
      }
    const e = estimates(drawn)
    for (const [key, value] of Object.entries(e))
      for (const stat of ['winRate', 'net'])
        if (Number.isFinite(value[stat])) (draws[`${key}.${stat}`] ??= []).push(value[stat])
  }
  for (const [key, value] of Object.entries(point))
    for (const stat of ['winRate', 'net']) {
      const sorted = (draws[`${key}.${stat}`] ?? []).sort((a, b) => a - b)
      if (!sorted.length || value[stat] === null || value[stat] === undefined) continue
      value[`${stat}Interval`] = [
        sorted[Math.floor(sorted.length * 0.025)],
        sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.975) - 1)],
      ]
    }
  return point
}

/** One row per cell: counts, hidden-check pass rate, medians, Skeleton use and document edits. */
export function cellTable(runs) {
  return FACTORIAL_ARMS.map((arm) => {
    const cell = runs.filter((run) => run.arm === arm)
    const usable = cell.filter((run) => !run.infrastructure)
    const shapes = usable.map(runShape)
    return {
      arm,
      ...cellOf(arm),
      runs: usable.length,
      infrastructure: cell.length - usable.length,
      hiddenCheckPass: usable.length
        ? usable.filter((run) => run.hardCheck?.passed).length / usable.length
        : null,
      medianTokens: median(usable.map((run) => run.tokens)),
      medianToolCalls: median(usable.map((run) => run.toolCalls?.length)),
      medianSeconds: median(usable.map((run) => run.durationMs / 1000)),
      usedSkeleton: usable.length
        ? shapes.filter((shape) => shape.skeletonCalls > 0).length / usable.length
        : null,
      editedDocs: usable.length
        ? shapes.filter((shape) => shape.docEdits > 0).length / usable.length
        : null,
    }
  })
}

const pct = (value, digits = 0) =>
  value === null || value === undefined ? '–' : `${(value * 100).toFixed(digits)}%`
const ratio = (log) => Math.exp(log)
const fmtRatio = (effect) =>
  effect
    ? `${ratio(effect.estimate).toFixed(2)}x (${ratio(effect.lower).toFixed(2)}–${ratio(effect.upper).toFixed(2)})`
    : '–'
const fmtPoints = (effect) =>
  effect
    ? `${(effect.estimate * 100).toFixed(1)} pts (${(effect.lower * 100).toFixed(1)} to ${(effect.upper * 100).toFixed(1)})`
    : '–'
const fmtJudged = (value) => {
  if (!value?.pairs) return '–'
  const interval = value.winRateInterval
    ? ` (${pct(value.winRateInterval[0])}–${pct(value.winRateInterval[1])})`
    : ''
  return `${pct(value.winRate)}${interval}; ${value.wins}–${value.losses}–${value.ties} W–L–T`
}
const fmtNet = (value) =>
  value?.net === null || value?.net === undefined
    ? '–'
    : `${value.net >= 0 ? '+' : ''}${value.net.toFixed(2)}${value.netInterval ? ` (${value.netInterval[0].toFixed(2)} to ${value.netInterval[1].toFixed(2)})` : ''}`

/** The whole factorial report as JSON and Markdown. */
export function buildFactorialReport(id, runs, judgments, { judgeVersion = null } = {}) {
  const cells = cellTable(runs)
  const tokens = factorialEffects(runs, (run) => (run.tokens > 0 ? Math.log(run.tokens) : NaN))
  const calls = factorialEffects(runs, (run) => Math.log(1 + (run.toolCalls?.length ?? NaN)))
  const seconds = factorialEffects(runs, (run) =>
    run.durationMs > 0 ? Math.log(run.durationMs) : NaN,
  )
  const pass = factorialEffects(runs, (run) =>
    run.hardCheck ? (run.hardCheck.passed ? 1 : 0) : NaN,
  )
  const resolved = resolveOrders(judgments)
  const judged = judgedEffects(resolved)
  const health = judgeHealth(judgments)
  const report = { id, arms: FACTORIAL_ARMS, cells, tokens, calls, seconds, pass, judged, health }

  const rows = [
    ['Skeleton, under toolbox', 'skeletonInToolbox'],
    ['Skeleton, under pstack', 'skeletonInPack'],
    ['**Skeleton (main effect)**', 'skeleton'],
    ['toolbox vs pstack, Skeleton off', 'toolboxVsPackSkeletonOff'],
    ['toolbox vs pstack, Skeleton on', 'toolboxVsPackSkeletonOn'],
    ['**toolbox vs pstack (main effect)**', 'toolboxVsPack'],
  ]
  const md = [
    `# Factorial bench ${id}`,
    '',
    'Skill set (toolbox `full` vs pstack `/poteto-mode`) × Skeleton (off vs on). Intervals are 95% bootstrap intervals that resample tasks, then runs (or judged pairs) within each task. Token, call and time effects are ratios of geometric means (focus ÷ other). Judged pairs are matched repetitions that differ in one factor.',
    '',
    '## Cells',
    '',
    '| Arm | Runs | Lost | Hidden check | Median tokens | Median tool calls | Median minutes | Used Skeleton | Edited a .md |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...cells.map(
      (cell) =>
        `| ${cell.arm} | ${cell.runs} | ${cell.infrastructure} | ${pct(cell.hiddenCheckPass)} | ${cell.medianTokens === null ? '–' : Math.round(cell.medianTokens).toLocaleString('en-US')} | ${cell.medianToolCalls ?? '–'} | ${cell.medianSeconds === null ? '–' : (cell.medianSeconds / 60).toFixed(1)} | ${pct(cell.usedSkeleton)} | ${pct(cell.editedDocs)} |`,
    ),
    '',
    `## Effects (${tokens.tasks} tasks with every cell filled)`,
    '',
    '| Effect | Tokens | Tool calls | Time | Hidden-check pass | Judge win rate (focus side) | Judge net score |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      ([label, key]) =>
        `| ${label} | ${fmtRatio(tokens.effects?.[key])} | ${fmtRatio(calls.effects?.[key])} | ${fmtRatio(seconds.effects?.[key])} | ${fmtPoints(pass.effects?.[key])} | ${fmtJudged(judged[key])} | ${fmtNet(judged[key])} |`,
    ),
    `| **Interaction** (Skeleton under toolbox ÷ under pstack) | ${fmtRatio(tokens.effects?.interaction)} | ${fmtRatio(calls.effects?.interaction)} | ${fmtRatio(seconds.effects?.interaction)} | ${fmtPoints(pass.effects?.interaction)} | – | ${fmtNet(judged.interaction)} |`,
    '',
    'For a Skeleton row the focus side is Skeleton on; for a toolbox row it is toolbox. A token ratio below 1 means the focus side used fewer tokens. The net score counts a win as +1, a loss as −1 and a tie as 0, divided by all judged pairs; the interaction is its difference between the two Skeleton rows. An interval that includes 1x (ratios) or 0 (points, net) means the data cannot tell the direction.',
    '',
    `## Judge health (Opus${judgeVersion === null ? '' : `, judge v${judgeVersion}`})`,
    '',
    ...health.checks.map(
      (check) =>
        `- ${check.ok ? 'ok' : '**fails**'} ${check.name}: ${check.value === null ? '–' : pct(check.value)} (expect ${check.expect})`,
    ),
    '',
  ].join('\n')
  return { report, markdown: md }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, ...args] = process.argv.slice(2)
  const option = (name, fallback) => {
    const index = args.indexOf(`--${name}`)
    return index === -1 ? fallback : args[index + 1]
  }
  if (command === 'run') {
    const id = option('id')
    const taskset = option('taskset')
    if (!id || !taskset) {
      console.error('run needs --id <id> and --taskset <set>')
      process.exit(1)
    }
    for (const step of factorialSteps({
      taskset,
      repeats: Number(option('repeats', 4)),
      workers: option('workers'),
      id,
    })) {
      console.log(`\n$ node ${step.join(' ')}`)
      const result = spawnSync(process.execPath, step, {
        stdio: 'inherit',
        env: { ...process.env, SKILL_BENCH_JUDGE: process.env.SKILL_BENCH_JUDGE ?? 'claude' },
      })
      if (result.status !== 0) process.exit(result.status ?? 1)
    }
  } else if (command === 'report') {
    const { JUDGE_VERSION, loadLedger, loadRuns } = await import('./skill-bench-judge.mjs')
    const id = args[0]
    const judgments = (await loadLedger(id)).filter((entry) => entry.judgeVersion === JUDGE_VERSION)
    const runs = await loadRuns(id)
    const { report, markdown } = buildFactorialReport(id, runs, judgments, {
      judgeVersion: JUDGE_VERSION,
    })
    console.log(markdown)
    const tasksets = option('taskset') ? [option('taskset')] : []
    const saved = await saveResults(id, { markdown, report, runs, tasksets })
    console.log(`Saved ${saved}. Commit it.`)
  } else {
    console.error('Use run or report.')
    process.exit(1)
  }
}
