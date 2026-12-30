// Where feedback lives. One JSON line per entry in <analytics dir>/feedback.jsonl:
// - `detected`: a hook saw a likely correction or a repeated failure (no text at all)
// - `recorded`: Claude or the user wrote down what went wrong, usually with a one-line lesson
// Lessons are replayed to later sessions on this machine (see hooks in ./hook.mjs). PostHog gets the
// categories of both; it gets the lesson's words only when the user turned sharing on.
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { currentSkill } from '../renamed-skills.mjs'
import { captureBody } from '../skill-usage/posthog.mjs'
import { overlap } from '../skill-usage/signals.mjs'

export const FEEDBACK_SCHEMA = 1
export const SOURCES = ['auto', 'latent', 'manual']
/** What went wrong, in fixed words, so PostHog can count it without reading any text. */
export const KINDS = [
  'wrong-result', // it does not work, or the answer was wrong
  'misread-ask', // did something other than what was asked
  'false-done', // said done when it was not
  'missed', // a review, test or check should have caught it
  'scope', // did too much or too little
  'design', // looks or reads wrong
  'stuck', // the same attempt failed again and again
  'other',
]
export const LESSON_MAX = 240
const STATE_DAYS = 30

const file = (dir) => join(dir, 'feedback.jsonl')

/** Drops what a lesson never needs and must not leak: addresses, links, home paths, long tokens. */
export const redact = (text) =>
  text
    .replace(/\bhttps?:\/\/\S+/gi, '[link]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/(?:~|\/(?:Users|home|root|private|mnt|tmp|var))\/\S*/g, '[path]')
    .replace(/\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{24,}\b/g, '[token]')

/** A lesson as stored: one line, redacted, at most LESSON_MAX characters; null when empty. */
export function cleanLesson(text) {
  const line = redact(String(text ?? ''))
    .replace(/\s+/g, ' ')
    .trim()
  return line ? line.slice(0, LESSON_MAX) : null
}

/** The project a folder belongs to: its repository's main checkout, so worktrees share lessons. */
export function projectOf(cwd) {
  if (!cwd) return null
  try {
    const common = execFileSync(
      'git',
      ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { cwd, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' },
    ).trim()
    return basename(common) === '.git' ? basename(dirname(common)) : basename(common)
  } catch {
    return basename(cwd) || null
  }
}

export function loadFeedback(dir) {
  if (!existsSync(file(dir))) return []
  return readFileSync(file(dir), 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line)]
      } catch {
        return []
      }
    })
}

/** Append one entry with an id and time, and return it. */
export function saveFeedback(dir, entry, { now = () => new Date().toISOString() } = {}) {
  const saved = { schema: FEEDBACK_SCHEMA, id: randomUUID().slice(0, 8), at: now(), ...entry }
  mkdirSync(dir, { recursive: true })
  appendFileSync(file(dir), `${JSON.stringify(saved)}\n`)
  return saved
}

/** Delete one entry for good. False when no entry has that id. */
export function forgetFeedback(dir, id) {
  const entries = loadFeedback(dir)
  const kept = entries.filter((entry) => entry.id !== id)
  if (kept.length === entries.length) return false
  writeFileSync(file(dir), kept.map((entry) => `${JSON.stringify(entry)}\n`).join(''))
  return true
}

/**
 * Lessons for one skill (or `skill: null` for those tied to none) that apply in this project.
 * Near-identical lessons count as one; the most repeated come first, then the newest.
 */
export function lessonsFor(entries, { skill = null, project = null, limit = 5 } = {}) {
  const groups = []
  const newestFirst = entries
    .filter(
      (entry) =>
        entry.stage === 'recorded' &&
        entry.lesson &&
        currentSkill(entry.skill ?? null) === skill &&
        (entry.scope === 'all' || entry.project === project),
    )
    .reverse()
  for (const entry of newestFirst) {
    const same = groups.find((group) => overlap(group.lesson, entry.lesson) >= 0.8)
    if (same) same.times++
    else groups.push({ id: entry.id, lesson: entry.lesson, times: 1 })
  }
  return groups.sort((a, b) => b.times - a.times).slice(0, limit)
}

/** True when the user lets lesson text leave the machine: TOOLBOX_FEEDBACK_SHARE=1. */
export const sharesText = (env = process.env) =>
  ['1', 'true', 'yes', 'on'].includes(String(env.TOOLBOX_FEEDBACK_SHARE ?? '').toLowerCase())

/** The `toolbox_feedback` PostHog body. Never the project; the lesson only when `share` is true. */
export function feedbackBody(entry, { share = false, ...context }) {
  return captureBody('toolbox_feedback', entry, {
    ...context,
    properties: {
      feedback_id: entry.id,
      stage: entry.stage,
      source: entry.source,
      kind: entry.kind,
      skill: entry.skill ?? null,
      skills_used: entry.skillsUsed ?? [],
      scope: entry.scope ?? null,
      has_lesson: Boolean(entry.lesson),
      lesson: share ? (entry.lesson ?? null) : null,
    },
  })
}

const stateDir = (dir) => join(dir, 'feedback-sessions')
/** One file per agent, so parallel subagents do not overwrite each other's counts. */
const statePath = (dir, session, agent) =>
  join(
    stateDir(dir),
    `${createHash('sha256')
      .update(`${session}/${agent ?? ''}`)
      .digest('hex')
      .slice(0, 16)}.json`,
  )

/** Counters for one session (or subagent): prompts, corrections, failures, toolbox skills used. */
export function loadState(dir, session, agent = null) {
  const empty = { prompts: 0, corrections: 0, failures: {}, skills: [] }
  try {
    return { ...empty, ...JSON.parse(readFileSync(statePath(dir, session, agent), 'utf8')) }
  } catch {
    return empty
  }
}

export function saveState(dir, session, agent, state) {
  const path = statePath(dir, session, agent)
  mkdirSync(stateDir(dir), { recursive: true })
  const temporary = `${path}.${process.pid}`
  writeFileSync(temporary, JSON.stringify(state))
  renameSync(temporary, path)
}

/** Remove the state of sessions idle for a month: feedback counters, or another `folder`'s files. */
export function pruneStates(dir, { now = Date.now(), folder = stateDir(dir) } = {}) {
  if (!existsSync(folder)) return
  for (const name of readdirSync(folder)) {
    const path = join(folder, name)
    if (now - statSync(path).mtimeMs > STATE_DAYS * 86_400_000) rmSync(path, { force: true })
  }
}
