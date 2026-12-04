#!/usr/bin/env node
// Skill usage analytics from Claude Code transcripts. Advisory only: the report points at
// episodes worth a human look; it never edits a skill (see docs/skill-evolution.md).
//
//   node scripts/skill-usage.mjs archive [--refresh] [--session <transcript.jsonl> | --hook]
//   node scripts/skill-usage.mjs judge [--limit 20] [--missed 10] [--skill <slug>]
//   node scripts/skill-usage.mjs report
//   node scripts/skill-usage.mjs all
//   node scripts/skill-usage.mjs event --hook   (Claude Code hook: log one skill event from stdin)
//   node scripts/skill-usage.mjs session --hook (SessionEnd hook: summarize the session's tokens)
//
// Data lives in ~/.toolbox/skill-analytics (TOOLBOX_ANALYTICS_DIR overrides it), never in the repo.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  analyticsDir,
  archiveAll,
  claudeProjectsDir,
  loadArchived,
  skillVersions,
  toolboxSkills,
  uniqueEpisodes,
} from './lib/skill-usage/archive.mjs'
import { isBenchPath } from './lib/skill-usage/claude-transcript.mjs'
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
import { buildReport, renderReport } from './lib/skill-usage/report.mjs'
import { posthogSessionEvent, sessionSummary } from './lib/skill-usage/session.mjs'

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
 * SessionEnd hook: summarize the session's tokens and Skeleton exposure into sessions.jsonl, and
 * send the summary to PostHog unless telemetry is off. Quiet on every failure, like `event`.
 */
export async function runSession(
  args,
  {
    dir = analyticsDir(),
    stdin = () => readFileSync(0, 'utf8'),
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = () => new Date().toISOString(),
  } = {},
) {
  if (!args.includes('--hook')) {
    console.error('session: use --hook, with a Claude Code SessionEnd hook input on stdin.')
    return null
  }
  if (deferToPlugin(env)) return null
  let summary = null
  try {
    const input = JSON.parse(stdin() || 'null')
    const path = input?.transcript_path
    if (!path || !existsSync(path) || isBenchPath(input.cwd ?? path)) return null
    summary = {
      at: now(),
      ...sessionSummary(path, {
        skills: toolboxSkills(root),
        cwd: input.cwd ?? null,
        reason: input.reason ?? null,
      }),
    }
    // The hook's id is the one Skeleton reads from CLAUDE_CODE_SESSION_ID, so the hashes join.
    if (input.session_id) summary.session = input.session_id
    mkdirSync(dir, { recursive: true })
    appendFileSync(join(dir, 'sessions.jsonl'), `${JSON.stringify(summary)}\n`)
  } catch {
    return null
  }
  if (telemetryEnabled(env)) {
    const body = posthogSessionEvent(summary, {
      distinctId: distinctId(),
      version: toolboxVersion(root),
      install: installKind(env),
      at: summary.at,
    })
    if (body) await sendToPosthog(body, { fetchImpl })
  }
  return summary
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

const COMMANDS = { archive: runArchive, judge: runJudge, report: runReport }
const EXTRA = { event: runEvent, session: runSession }

if (import.meta.url === `file://${process.argv[1]}`) {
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
