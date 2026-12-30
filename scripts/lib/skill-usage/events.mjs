// A live log of skill calls, written by Claude Code hooks as they happen. Transcripts are rich but
// late, lossy (Claude Code deletes them after 30 days) and miss subagents unless archived; the
// event log is the cheap ground truth for how often each skill was called, and by whom.
//
// One JSON line per event in <analytics dir>/events.jsonl. No prompt text, skill args or replies:
// only names, ids, timings and the working directory.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { currentSkill } from '../renamed-skills.mjs'
import { isBenchPath, skillSlug } from './claude-transcript.mjs'

export const EVENT_SCHEMA = 1
const SKILL_TOOL_EVENTS = new Set(['PreToolUse', 'PostToolUse', 'PostToolUseFailure'])

const ids = (input) => ({
  session: input.session_id ?? null,
  promptId: input.prompt_id ?? null,
  agentId: input.agent_id ?? null,
  agentType: input.agent_type ?? null,
  cwd: input.cwd ?? null,
})

/**
 * The event worth keeping from one Claude Code hook input, or null.
 * - `skill-start` / `skill-loaded` / `skill-failed`: the Skill tool, in the main session or a
 *   subagent (`agentId` set)
 * - `slash`: a typed /command expanded into a prompt (skills and other commands alike)
 * - `subagent-start`, `session-end`: denominators and boundaries
 * Bench and harness sessions are dropped, as in the transcript archive.
 */
export function eventFromHook(input, { now = () => new Date().toISOString() } = {}) {
  if (!input || typeof input !== 'object' || isBenchPath(input.cwd ?? '')) return null
  const base = { schema: EVENT_SCHEMA, at: now(), ...ids(input) }
  const name = input.hook_event_name
  if (SKILL_TOOL_EVENTS.has(name)) {
    if (input.tool_name !== 'Skill' || !input.tool_input?.skill) return null
    const kind =
      name === 'PreToolUse'
        ? 'skill-start'
        : name === 'PostToolUse' && input.tool_response?.success !== false
          ? 'skill-loaded'
          : 'skill-failed'
    return {
      ...base,
      kind,
      skill: skillSlug(input.tool_input.skill),
      toolUseId: input.tool_use_id ?? null,
      durationMs: input.duration_ms ?? null,
      ...(kind === 'skill-failed' ? { error: String(input.error ?? '').slice(0, 200) } : {}),
    }
  }
  if (name === 'UserPromptExpansion' && input.expansion_type === 'slash_command')
    return {
      ...base,
      kind: 'slash',
      skill: skillSlug(input.command_name ?? null),
      source: input.command_source ?? null,
    }
  if (name === 'SubagentStart') return { ...base, kind: 'subagent-start' }
  if (name === 'SessionEnd') return { ...base, kind: 'session-end', reason: input.reason ?? null }
  return null
}

/** Append one event. Never throws: a hook must not break the session it watches. */
export function appendEvent(dir, event) {
  if (!event) return false
  try {
    mkdirSync(dir, { recursive: true })
    appendFileSync(join(dir, 'events.jsonl'), `${JSON.stringify(event)}\n`)
    return true
  } catch {
    return false
  }
}

/** Every logged event; unreadable lines are skipped. */
export function loadEvents(dir) {
  const path = join(dir, 'events.jsonl')
  if (!existsSync(path)) return []
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        const event = JSON.parse(line)
        return [{ ...event, skill: currentSkill(event.skill) }]
      } catch {
        return []
      }
    })
}

/**
 * Per toolbox skill: calls seen by the hooks, split by where they came from, and how many of the
 * tool calls also reached the transcript archive (joined by tool_use_id).
 * @param {object[]} events from loadEvents
 * @param {object[]} episodes unique archived episodes
 * @param {Set<string>} skills toolbox skill names
 */
export function summarizeEvents(events, episodes, skills) {
  const archivedCalls = new Set(episodes.map((episode) => episode.id.split('__').at(-1)))
  const rows = new Map()
  const row = (skill) => {
    if (!rows.has(skill))
      rows.set(skill, {
        skill,
        calls: 0,
        main: 0,
        subagent: 0,
        slash: 0,
        failed: 0,
        archived: 0,
        subagentTypes: {},
      })
    return rows.get(skill)
  }
  for (const event of events) {
    if (!skills.has(event.skill)) continue
    if (event.kind === 'skill-start') {
      const r = row(event.skill)
      r.calls++
      if (event.agentId) {
        r.subagent++
        const type = event.agentType ?? 'unknown'
        r.subagentTypes[type] = (r.subagentTypes[type] ?? 0) + 1
      } else r.main++
      if (event.toolUseId && archivedCalls.has(event.toolUseId)) r.archived++
    } else if (event.kind === 'slash') {
      const r = row(event.skill)
      r.calls++
      r.slash++
    } else if (event.kind === 'skill-failed') row(event.skill).failed++
  }
  const times = events
    .map((event) => event.at)
    .filter(Boolean)
    .sort()
  return {
    events: events.length,
    sessions: new Set(events.map((event) => event.session).filter(Boolean)).size,
    from: times[0] ?? null,
    to: times.at(-1) ?? null,
    rows: [...rows.values()].sort((a, b) => b.calls - a.calls || a.skill.localeCompare(b.skill)),
  }
}
