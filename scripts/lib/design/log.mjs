// What happened to each piece of design work done with the taste and swatches skills. One JSON line
// per event in <analytics dir>/design.jsonl. Events of one piece of work share a `design` id, so
// PostHog can show which skill led to the other, how each round of options ended, and whether the
// result was built and kept.
//
// Stages, in the order they usually happen:
// - `started`   a hook saw taste or swatches load
// - `shown`     sheet.mjs put options side by side
// - `replied`   the user wrote something after options were shown
// - `answered`  record.mjs recorded the answer
// - `looked`    taste's camera photographed a page
// - `built`     a commit changed interface files
// - `reacted`   the user's first message after work was looked at or committed
// - `kept`      7 and 30 days on, how much of the build is still on the default branch
// - `closed`    record.mjs wrote the retro
import { randomUUID } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { captureBody } from '../skill-usage/posthog.mjs'

export const DESIGN_SCHEMA = 1
export const DESIGN_SKILLS = new Set(['taste', 'swatches'])
const DAY = 86_400_000
const IDLE_DAYS = 3
const FOLLOWS_DAYS = 14

const file = (dir) => join(dir, 'design.jsonl')

export function loadDesign(dir) {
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

/** The place of a plainly picked option, 1 for A, or null. */
const positionOf = (picked = '') => {
  const letter = picked.trim().match(/^(?:option\s+)?([A-Z])(?![\w'’])/i)?.[1]
  return letter ? letter.toUpperCase().charCodeAt(0) - 64 : null
}

const since = (from, to) => Date.parse(to) - Date.parse(from)
const minutes = (from, to) => Math.max(0, Math.round(since(from, to) / 60_000))
const last = (events, ...stages) => events.findLast((event) => stages.includes(event.stage)) ?? null
const answers = (events) =>
  events.filter((event) => event.stage === 'answered' && event.mode !== 'question')

/** The events of the session's current piece of work, oldest first; empty when there is none. */
export function currentDesign(events, session, now = new Date().toISOString()) {
  const newest = events.findLast((event) => event.session === session && event.stage !== 'kept')
  if (!session || !newest || since(newest.at, now) > IDLE_DAYS * DAY) return []
  return events.filter((event) => event.design === newest.design)
}

/** True while options were shown and no answer to them is recorded. */
export const awaitsAnswer = (work) =>
  ['shown', 'replied'].includes(last(work, 'shown', 'replied', 'answered')?.stage)

/** How the newest round ended, `unrecorded` when no answer was logged, `no-options` without one. */
export const pickOutcome = (work) =>
  awaitsAnswer(work) ? 'unrecorded' : (answers(work).at(-1)?.outcome ?? 'no-options')

/** What only the events before this one can tell: which round it is, and how long the user took. */
function derived(stage, values, work, at) {
  const round = answers(work).length + 1
  const lastAnswer = work.findLastIndex((event) => event.stage === 'answered')
  const shown = work.slice(lastAnswer + 1).filter((event) => event.stage === 'shown')
  if (stage === 'started') return { repeat: work.some((event) => event.skill === values.skill) }
  if (stage === 'shown') return { round, run: shown.length + 1 }
  if (stage === 'looked') return { run: work.filter((e) => e.stage === 'looked').length + 1 }
  if (stage === 'replied') return { round, waited: minutes(shown.at(-1).at, at) }
  if (stage === 'answered')
    return {
      round: values.mode === 'question' ? null : round,
      options: shown.at(-1)?.options ?? null,
      position: values.outcome === 'picked' ? positionOf(values.picked) : null,
    }
  if (stage === 'closed')
    return { rounds: round - 1, nones: answers(work).filter((e) => e.outcome === 'none').length }
  return {}
}

/** A skill loading again after its earlier work was committed starts a new piece of work. */
const startsAfresh = (stage, skill, work) =>
  stage === 'started' &&
  work.some((event) => event.stage === 'built') &&
  work.some((event) => event.skill === skill)

/** The last design work of another session in this project, or earlier in this one. */
const followed = (events, project, at) =>
  project
    ? (events.findLast(
        (event) => event.project === project && since(event.at, at) <= FOLLOWS_DAYS * DAY,
      )?.design ?? null)
    : null

/**
 * Append one event to its piece of work, opening one when the session has none, and return it with
 * what PostHog needs (`skills` in the order they joined, `seq`, `minutes` since the start).
 */
export function saveDesign(
  dir,
  { stage, skill = null, session, project = null, ...values },
  { now = () => new Date().toISOString() } = {},
) {
  const at = now()
  const events = loadDesign(dir)
  const open = currentDesign(events, session, at)
  const work = startsAfresh(stage, skill, open) ? [] : open
  const saved = {
    schema: DESIGN_SCHEMA,
    at,
    design: work[0]?.design ?? randomUUID().slice(0, 12),
    stage,
    skill,
    session,
    project,
    skills: [...new Set([...work.map((event) => event.skill), skill].filter(Boolean))],
    seq: work.length + 1,
    minutes: work.length ? minutes(work[0].at, at) : 0,
    follows: work.length ? (work[0].follows ?? null) : followed(events, project, at),
    pick: pickOutcome(work),
    ...values,
    ...derived(stage, { skill, ...values }, work, at),
  }
  if (stage === 'answered' && values.mode !== 'question') saved.pick = values.outcome
  appendDesign(dir, saved)
  return saved
}

export function appendDesign(dir, event) {
  mkdirSync(dir, { recursive: true })
  appendFileSync(file(dir), `${JSON.stringify(event)}\n`)
}

/**
 * What may leave the machine besides the ids and skills: counts and fixed words. The rest (project,
 * paths, line hashes, the pick as written) stays here, and so does any field not named below.
 */
const SENT = [
  ...['seq', 'minutes', 'trigger', 'repeat'],
  ...['round', 'run', 'options', 'sets', 'warnings', 'fails', 'in_app', 'motion', 'waited'],
  ...['mode', 'outcome', 'position', 'axis', 'by', 'strength', 'streak', 'rounds', 'nones'],
  ...['reaction', 'after', 'file_count', 'line_count', 'day', 'kept_share', 'result', 'backfilled'],
]

/** The `toolbox_design` PostHog body. The user's words go only when `share` is true. */
export function designBody(event, { share = false, ...context }) {
  const words = (key) => (share ? (event[key] ?? null) : null)
  return captureBody('toolbox_design', event, {
    ...context,
    properties: {
      design_id: event.design,
      follows_design_id: event.follows ?? null,
      stage: event.stage,
      skill: event.skill,
      skills: event.skills,
      path: event.skills.join(' > '),
      pick_outcome: event.pick,
      ...Object.fromEntries(SENT.filter((key) => key in event).map((key) => [key, event[key]])),
      ...(event.stage === 'answered'
        ? { reason: words('reason'), keep: words('keep'), drop: words('drop') }
        : {}),
    },
  })
}
