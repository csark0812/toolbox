// Reads Claude Code session transcripts (~/.claude/projects/<project>/<session>.jsonl) and names
// what each record is. The format is internal to Claude Code and changes between versions, so
// anything unrecognised is counted, never fatal.
import { closeSync, openSync, readSync } from 'node:fs'
import { currentSkill } from '../renamed-skills.mjs'

/**
 * Bench, judge and harness sessions: synthetic work that must never count as real use. The hillclimb
 * runs and other tests use folders in `~/.cache/work`, a name that does not tell the agent it is being tested.
 */
const BENCH_PATH =
  /agent-harness-(?:seal|claude|openai)-|skill-bench-judge-|bench-workspace-|\.agent-test\/executions\/|agent-test-executions|toolbox-bench|\/\.cache\/work\//

export const isBenchPath = (text = '') => BENCH_PATH.test(text)

/**
 * A skill name without the `toolbox:` prefix Claude Code adds to skills loaded from the toolbox
 * plugin, so `toolbox:council` and a clone's `council` count as the same skill. A renamed skill gets
 * the name it has today. A bare `feedback` stays as it is: that is Claude Code's own command.
 */
export const skillSlug = (name) => {
  if (typeof name !== 'string' || name === 'feedback') return name
  return currentSkill(name.replace(/^toolbox:/, ''))
}

const CHUNK = 8 << 20
/** Lines this long are API request dumps, not conversation; they are skipped unparsed. */
export const MAX_LINE = 16 << 20
const KEEP = new Set(['user', 'assistant', 'subagent-start'])

/**
 * Each line of a file as a Buffer with its 1-based number and where it starts, read in chunks (files
 * can pass 1 GB). `from` starts at that byte, which must begin a line; numbers then count from there.
 */
function* lines(path, from = 0) {
  const fd = openSync(path, 'r')
  const chunk = Buffer.alloc(CHUNK)
  let parts = []
  let size = 0
  let number = 1
  let oversized = false
  let offset = from
  let position = from
  try {
    for (let read; (read = readSync(fd, chunk, 0, CHUNK, position)) > 0; position += read) {
      let start = 0
      for (
        let end = chunk.indexOf(10, start);
        end !== -1 && end < read;
        end = chunk.indexOf(10, start)
      ) {
        if (!oversized) parts.push(Buffer.from(chunk.subarray(start, end)))
        yield { number: number++, offset, buffer: oversized ? null : Buffer.concat(parts) }
        offset = position + end + 1
        parts = []
        size = 0
        oversized = false
        start = end + 1
      }
      if (start < read && !oversized) {
        size += read - start
        if (size > MAX_LINE) {
          oversized = true
          parts = []
        } else parts.push(Buffer.from(chunk.subarray(start, read)))
      }
    }
    if (parts.length || oversized)
      yield { number, offset, buffer: oversized ? null : Buffer.concat(parts) }
  } finally {
    closeSync(fd)
  }
}

/**
 * The user and assistant records with their 1-based line numbers, plus the skill names Claude Code
 * listed to the model in the session. Other record types (API dumps, titles, snapshots) are
 * dropped. Unparsable lines are counted, oversized ones skipped. `from` skips to a record's `offset`.
 */
export function readTranscript(path, { from = 0 } = {}) {
  const records = []
  const listed = new Set()
  const shortened = new Set()
  let listings = 0
  let unparsable = 0
  let oversized = 0
  for (const { number, offset, buffer } of lines(path, from)) {
    if (!buffer) {
      oversized++
      continue
    }
    if (!buffer.length || buffer.toString('utf8', 0, 1).trim() === '') continue
    try {
      const record = JSON.parse(buffer.toString('utf8'))
      if (KEEP.has(record.type)) records.push({ ...record, line: number, offset })
      else if (record.attachment?.type === 'skill_listing') {
        listings++
        const listing = skillListing(record.attachment.content)
        for (const name of listing.listed) listed.add(name)
        for (const name of listing.shortened) shortened.add(name)
      }
    } catch {
      unparsable++
    }
  }
  // `listed` and `shortened` are null when the transcript holds no skill listing (older Claude Code
  // versions). `shortened`: skills shown with a cut description (ending in …) or by name only.
  return {
    records,
    unparsable,
    oversized,
    listed: listings ? listed : null,
    shortened: listings ? shortened : null,
  }
}

/**
 * Skill names in a `skill_listing` attachment: one `- name: description`,
 * `- name (source): description` or bare `- name` line per skill. Claude Code drops or cuts
 * descriptions when the listing is over its budget, plugin skills first.
 */
export function listedSkillNames(content = '') {
  return listingLines(content).map((line) => line.name)
}

/**
 * The skills a listing showed, and those it showed with a cut description or by name only. A
 * plugin skill (`toolbox:grill`) is recorded under its full name and its bare name, so it matches
 * the bare names the fingerprints use, and under today's name if it was renamed.
 */
export function skillListing(content = '') {
  const listed = new Set()
  const shortened = new Set()
  for (const { name, description } of listingLines(content)) {
    const names = [name, name.slice(name.lastIndexOf(':') + 1), skillSlug(name)]
    for (const each of names) {
      listed.add(each)
      if (!description || description.endsWith('…')) shortened.add(each)
    }
  }
  return { listed, shortened }
}

const listingLines = (content) =>
  String(content)
    .split('\n')
    .map((line) => line.match(/^- (\S+?)(?: \([^)]*\))?(?:: (.*)|:?\s*)$/))
    .filter(Boolean)
    .map((match) => ({ name: match[1], description: (match[2] ?? '').trim() }))

/** The plain text of a message's content, whether a string or a list of blocks. */
export function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block?.type === 'text')
    .map((block) => block.text)
    .join('\n')
}

/** Text with host-added <system-reminder> blocks removed, as the person typed it. */
export const withoutReminders = (text) =>
  text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim()

const INTERRUPT = '[Request interrupted by user'
const SKILL_BODY = 'Base directory for this skill:'
const NOT_HUMAN = /^\s*<(task-notification|local-command-|bash-stdout|bash-input)/

/**
 * What a `user` record is:
 * - `prompt`: text the person typed
 * - `slash`: a typed `/command` (a skill, or a built-in such as /model)
 * - `relay`: a brief from another Claude session (a coordinator that started or steers this one)
 * - `skill-body`: the skill text Claude Code injects after a skill starts
 * - `tool-result`, `interrupt`, `compact`, `notification` (task, peer or plugin messages), `meta`
 */
export function userRecordKind(record) {
  const content = record.message?.content
  if (record.isCompactSummary) return 'compact'
  if (Array.isArray(content) && content.some((block) => block?.type === 'tool_result'))
    return 'tool-result'
  const text = withoutReminders(textOf(content))
  if (text.startsWith(SKILL_BODY)) return 'skill-body'
  if (text.includes(INTERRUPT)) return 'interrupt'
  // A session another Claude session started or briefed: its note is the prompt.
  if (/^<(?:relay|cross-session-message)\b/.test(text)) return 'relay'
  if (record.isMeta) return 'meta'
  const origin = record.origin?.kind
  if (origin && origin !== 'human') return 'notification'
  if (NOT_HUMAN.test(text)) return 'notification'
  if (text.includes('<command-name>')) return 'slash'
  return text.trim() ? 'prompt' : 'meta'
}

/** `{ name, args }` of a typed slash command, or null. */
export function slashCommand(record) {
  const text = textOf(record.message?.content)
  const name = text.match(/<command-name>\/?([^<]+)<\/command-name>/)?.[1]?.trim()
  if (!name) return null
  return { name, args: text.match(/<command-args>([\s\S]*?)<\/command-args>/)?.[1]?.trim() ?? '' }
}

/** The skill text without the injected header line or a trailing ARGUMENTS block. */
export function skillBodyText(record) {
  return textOf(record.message?.content)
    .replace(/^Base directory for this skill:[^\n]*\n+/, '')
    .replace(/\n+ARGUMENTS:[\s\S]*$/, '')
}

/** Content blocks of an assistant record (each record usually holds one block). */
export const blocksOf = (record) =>
  Array.isArray(record.message?.content) ? record.message.content : []
