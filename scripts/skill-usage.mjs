#!/usr/bin/env node
// Skill usage analytics from Claude Code transcripts. Advisory only: the report points at
// episodes worth a human look; it never edits a skill (see docs/skill-evolution.md).
//
//   node scripts/skill-usage.mjs archive [--refresh] [--session <transcript.jsonl> | --hook]
//   node scripts/skill-usage.mjs judge [--limit 20] [--missed 10] [--skill <slug>]
//   node scripts/skill-usage.mjs report
//   node scripts/skill-usage.mjs all
//   node scripts/skill-usage.mjs tasks --hook   (Claude Code hook: log and send this session's tasks)
//   node scripts/skill-usage.mjs tasks --all    (every transcript on this machine, once)
//   node scripts/skill-usage.mjs event --hook   (Claude Code hook: log one skill event from stdin)
//
// Data lives in ~/.toolbox/skill-analytics (TOOLBOX_ANALYTICS_DIR overrides it), never in the repo.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  analyticsDir,
  archiveAll,
  claudeProjectsDir,
  listTranscripts,
  loadArchived,
  skillVersions,
  subagentOf,
  toolboxSkills,
  uniqueEpisodes,
} from './lib/skill-usage/archive.mjs'
import {
  appendEvent,
  eventFromHook,
  loadEvents,
  summarizeEvents,
} from './lib/skill-usage/events.mjs'
import {
  deferToPlugin,
  distinctId,
  installKind,
  posthogEvent,
  sendToPosthog,
  telemetryEnabled,
  toolboxVersion,
} from './lib/skill-usage/posthog.mjs'
import { pruneStates } from './lib/feedback/store.mjs'
import { recordHook } from './lib/skill-usage/recorder.mjs'
import { checkKept, keptBody, saveAllTasks, saveTasks, taskBody } from './lib/skill-usage/tasks.mjs'
import { buildReport, renderReport } from './lib/skill-usage/report.mjs'

// judge.mjs needs the `yaml` dependency. Hooks run from the plugin cache, which has no
// node_modules, so it loads only for the commands that use it.
const judgeModule = () => import('./lib/skill-usage/judge.mjs')

const root = join(import.meta.dirname, '..')

function option(args, name, fallback) {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? fallback : args[index + 1]
}

/**
 * The transcript to archive: `--session <path>`, or with `--hook` the `transcript_path` of the
 * Claude Code hook input on stdin (a SessionEnd hook). Null means every transcript.
 */
export function sessionToArchive(args, stdin = () => readFileSync(0, 'utf8')) {
  if (args.includes('--hook')) return JSON.parse(stdin() || '{}').transcript_path ?? null
  return option(args, 'session', null)
}

export function runArchive(
  args,
  { dir = analyticsDir(), projectsDir = claudeProjectsDir(), env = process.env } = {},
) {
  if (args.includes('--hook') && deferToPlugin(env)) return null
  const only = sessionToArchive(args)
  if (args.includes('--hook') && (!only || !existsSync(only))) return null
  const totals = archiveAll({
    projectsDir,
    dir,
    skills: toolboxSkills(root),
    refresh: args.includes('--refresh'),
    only,
  })
  console.log(
    `archive: ${totals.episodes} new episode(s), ${totals.candidates} new candidate task(s) from ${totals.transcripts} transcript(s); ${totals.unchanged} unchanged, ${totals.bench} bench skipped, ${totals.unparsable} unparsable and ${totals.oversized} oversized line(s) skipped. Data: ${dir}`,
  )
  return totals
}

const archived = (dir) => ({
  episodes: uniqueEpisodes(loadArchived(dir)),
  candidates: loadArchived(dir, 'candidates'),
})

/** Only one skill's episodes and candidates, when `--skill <slug>` is given. */
export function forSkill({ episodes, candidates }, skill) {
  if (!skill) return { episodes, candidates }
  return {
    episodes: episodes.filter((episode) => episode.skill === skill),
    candidates: candidates.filter((task) => task.candidates.includes(skill)),
  }
}

export async function runJudge(args, { dir = analyticsDir(), judge } = {}) {
  mkdirSync(dir, { recursive: true })
  const { judgeSample, sealedAsk } = await judgeModule()
  const { name, ask } = judge ?? (await sealedAsk())
  const result = await judgeSample({
    dir,
    root,
    ...forSkill(archived(dir), option(args, 'skill', null)),
    limit: Number(option(args, 'limit', 20)),
    missed: Number(option(args, 'missed', 10)),
    ask,
    judgeName: name,
    log: (line) => console.log(line),
  })
  console.log(
    `judge: ${result.episodes} episode(s) and ${result.misses} candidate(s) judged by ${name}, ${result.errors} error(s) (see judge-errors.jsonl).`,
  )
  return result
}

/**
 * Log one hook event (`--hook`, input on stdin) locally, and send toolbox skill calls to PostHog
 * unless telemetry is off. Always exits quietly: a broken log must never block or slow the
 * session that fired the hook.
 */
export async function runEvent(
  args,
  {
    dir = analyticsDir(),
    stdin = () => readFileSync(0, 'utf8'),
    env = process.env,
    fetchImpl = globalThis.fetch,
  } = {},
) {
  if (!args.includes('--hook')) {
    console.error('event: use --hook, with a Claude Code hook input on stdin.')
    return null
  }
  if (deferToPlugin(env)) return null
  let input = null
  try {
    input = JSON.parse(stdin() || 'null')
  } catch {
    return null
  }
  const event = eventFromHook(input)
  if (!appendEvent(dir, event)) return null
  if (telemetryEnabled(env)) {
    const body = posthogEvent(event, {
      skills: toolboxSkills(root),
      distinctId: distinctId(),
      version: toolboxVersion(root),
      install: installKind(env),
    })
    if (body) await sendToPosthog(body, { fetchImpl })
  }
  return event
}

/**
 * Log and send task rows. `--hook` reads a hook input on stdin: a session start checks whether the
 * code of earlier tasks lasted, any other event saves that session's new and changed tasks. `--all`
 * goes through every transcript. Quiet on every failure: a hook must not break a session.
 */
export async function runTasks(
  args,
  {
    dir = analyticsDir(),
    projectsDir = claudeProjectsDir(),
    stdin = () => readFileSync(0, 'utf8'),
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = Date.now(),
  } = {},
) {
  const hook = args.includes('--hook')
  if (!hook && !args.includes('--all')) {
    console.error('tasks: use --hook, with a Claude Code hook input on stdin, or --all.')
    return null
  }
  if (hook && deferToPlugin(env)) return null
  const toolbox = toolboxSkills(root)
  const context = {
    version: toolboxVersion(root),
    install: installKind(env),
    backfilled: !hook,
    now,
  }
  const post = (body) => sendToPosthog(body, { fetchImpl })
  // A backfill sends each row once ever, so it tries twice.
  const deliver = async (body) => (await post(body)) || (!hook && (await post(body)))
  const send = async (rows, body) => {
    if (!telemetryEnabled(env)) return 0
    let sent = 0
    // A few at a time: a backfill has thousands.
    for (let i = 0; i < rows.length; i += 20) {
      const bodies = rows
        .slice(i, i + 20)
        .map((row) => body(row, { ...context, distinctId: distinctId() }))
      const results = await Promise.all(bodies.map(deliver))
      sent += results.filter(Boolean).length
    }
    return sent
  }
  if (!hook) {
    const paths = listTranscripts(projectsDir).filter((path) => !subagentOf(path))
    const rows = saveAllTasks(dir, paths, { toolbox })
    const sent = await send(rows, taskBody)
    console.log(`tasks: ${rows.length} new or changed, ${sent} sent. Data: ${dir}`)
    return rows
  }
  try {
    const input = JSON.parse(stdin())
    if (input.hook_event_name === 'SessionStart') {
      const kept = checkKept(dir, now)
      pruneStates(dir, { now, folder: join(dir, 'task-sessions') })
      await send(kept, keptBody)
      return kept
    }
    const transcript = existsSync(input.transcript_path ?? '')
    if (!transcript && !env.CLAUDE_CODE_REMOTE) return null
    const path = transcript ? input.transcript_path : recordHook(dir, input, now)
    if (/^(?:PostToolUse|SubagentStart)/.test(input.hook_event_name)) return []
    const rows = saveTasks(dir, path, { toolbox })
    await send(rows, taskBody)
    return rows
  } catch {
    return null
  }
}

export async function runReport(args, { dir = analyticsDir() } = {}) {
  const { loadJudgments } = await judgeModule()
  mkdirSync(dir, { recursive: true })
  const skills = toolboxSkills(root)
  const { episodes, candidates } = archived(dir)
  const report = buildReport({
    episodes,
    candidates,
    events: summarizeEvents(loadEvents(dir), episodes, skills),
    judgments: loadJudgments(dir, 'judgments.jsonl'),
    misses: loadJudgments(dir, 'misses.jsonl'),
    versions: skillVersions(root, skills),
  })
  writeFileSync(join(dir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(join(dir, 'report.md'), renderReport(report))
  console.log(`report: ${join(dir, 'report.md')}`)
  return report
}

/**
 * True when Node was started on this file. Compares real paths: a naive `file://${argv[1]}` check
 * fails when the path has a space (URL-encoded as %20, as in Claude Desktop's
 * "~/Library/Application Support/..." plugin copies) or runs through a symlink (macOS /tmp,
 * Cursor's local plugin link), and then the hook silently does nothing.
 */
export function invokedDirectly(argv1, moduleUrl) {
  try {
    return Boolean(argv1) && realpathSync(argv1) === realpathSync(fileURLToPath(moduleUrl))
  } catch {
    return false
  }
}

const COMMANDS = { archive: runArchive, judge: runJudge, report: runReport }
const EXTRA = { event: runEvent, tasks: runTasks }

if (invokedDirectly(process.argv[1], import.meta.url)) {
  const [command = 'all', ...args] = process.argv.slice(2)
  const steps = command === 'all' ? Object.keys(COMMANDS) : [command]
  for (const step of steps) {
    const run = COMMANDS[step] ?? EXTRA[step]
    if (!run) {
      console.error(
        `Unknown command "${step}". Use one of: ${[...Object.keys(COMMANDS), ...Object.keys(EXTRA)].join(', ')}, all`,
      )
      process.exit(2)
    }
    await run(args)
  }
}
