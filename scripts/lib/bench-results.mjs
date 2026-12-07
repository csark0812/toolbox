// Committed results of a skill bench. Raw runs stay in .agent-test (gitignored, large, and they hold
// fixture diffs), so without this a checkout that ran a bench takes its numbers with it. The report
// and one small line per run go to agent-suites/skill-bench/results/<id>/, which is committed.
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const RESULTS_DIR = 'agent-suites/skill-bench/results'

/** A shell command that runs tests, a type check, a build or a benchmark. */
const VERIFY =
  /\b(npm (run )?(test|build|check)|npx (vitest|jest|tsc)|bun test|vitest|jest|pytest|node --test|tsc\b|go test|cargo test|make test)/

const commandOf = (call) =>
  typeof call?.args === 'object' && call.args
    ? String(call.args.command ?? call.args.cmd ?? '')
    : ''

/**
 * One small, committable line per run: cost and the shape of the work, never its content. Turn
 * count drives tokens (the whole context is resent each turn), so tool calls are kept by name.
 * @param {object} run a saved run record from .agent-test/skill-bench/<id>/runs
 */
export function runSummary(run) {
  const calls = run.toolCalls ?? []
  const tools = {}
  for (const call of calls) tools[call.name] = (tools[call.name] ?? 0) + 1
  const shell = calls.filter((call) => commandOf(call))
  return {
    task: run.task,
    arm: run.arm,
    runner: run.runner ?? null,
    repetition: run.repetition,
    ...(run.infrastructure ? { infrastructure: true } : {}),
    tokens: run.tokens ?? null,
    usage: run.usage ?? null,
    seconds: Number.isFinite(run.durationMs) ? Math.round(run.durationMs / 1000) : null,
    toolCalls: calls.length,
    tools,
    verifyRuns: shell.filter((call) => VERIFY.test(commandOf(call))).length,
    hardCheckPassed: run.hardCheck ? run.hardCheck.passed : null,
  }
}

const git = (args) => {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
  }
}

/**
 * Write the report and per-run summaries for a bench where they get committed.
 * @param {string} id bench id
 * @param {{ markdown: string, report: object, runs: object[], tasksets?: string[] }} bench
 */
export async function saveResults(
  id,
  { markdown, report, runs, tasksets = [] },
  { dir = RESULTS_DIR } = {},
) {
  const target = join(dir, id)
  await mkdir(target, { recursive: true })
  const meta = {
    id,
    toolboxCommit: git(['rev-parse', '--short', 'HEAD']),
    // The comparison packs this checkout has fetched, at the commit each run used.
    packs: Object.fromEntries(
      ['pstack', 'taste-skill']
        .map((name) => [name, git(['-C', join('_agent/packs', name), 'rev-parse', 'HEAD'])])
        .filter(([, commit]) => commit),
    ),
    tasksets,
    writtenAt: new Date().toISOString(),
  }
  await writeFile(join(target, 'report.md'), markdown)
  await writeFile(join(target, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  await writeFile(join(target, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`)
  await writeFile(
    join(target, 'runs.jsonl'),
    `${runs.map((run) => JSON.stringify(runSummary(run))).join('\n')}\n`,
  )
  return target
}
