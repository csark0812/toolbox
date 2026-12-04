// One summary per Claude Code session: tokens, size and Skeleton exposure, written when the session
// ends. It is the denominator for the question "does Skeleton cut token spend": Skeleton's own
// `skeleton_command` events carry the same `session_hash`, so the two join in PostHog.
//
// What it holds: token counts by kind, request and prompt counts, the main model, duration, how
// many subagents, toolbox skill calls and Skeleton CLI calls ran, and whether the working directory
// is in a Skeleton repository. Never prompts, replies, commands, paths or repository names.
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { subagentTranscripts } from './archive.mjs'
import { blocksOf, readTranscript, skillSlug, userRecordKind } from './claude-transcript.mjs'
import { POSTHOG_KEY } from './posthog.mjs'

export const SESSION_SCHEMA = 1
const SKELETON_CALL = /(?:^|[\s;&|(/])skeleton(?:\.ts)?\s+[a-z]/
const SKELETON_CONTEXT = /(?:^|[\s;&|(/])skeleton(?:\.ts)?\s+context\b/

const emptyTokens = () => ({ input: 0, output: 0, cache_read: 0, cache_creation: 0 })

/**
 * Token use of one transcript. Claude Code writes one record per content block, and every block
 * of one API response repeats that response's usage, so usage counts once per message id.
 */
function tally(records, totals) {
  const seen = new Set()
  for (const record of records) {
    if (record.type === 'assistant') {
      const message = record.message ?? {}
      const usage = message.usage
      // `<synthetic>` records are Claude Code's own error notes, not API responses.
      const real = usage && !String(message.model ?? '').startsWith('<')
      if (real && !seen.has(message.id ?? record.uuid)) {
        seen.add(message.id ?? record.uuid)
        totals.requests++
        totals.tokens.input += usage.input_tokens ?? 0
        totals.tokens.output += usage.output_tokens ?? 0
        totals.tokens.cache_read += usage.cache_read_input_tokens ?? 0
        totals.tokens.cache_creation += usage.cache_creation_input_tokens ?? 0
        if (message.model)
          totals.models[message.model] =
            (totals.models[message.model] ?? 0) + (usage.output_tokens ?? 0)
      }
      for (const block of blocksOf(record)) {
        if (block?.type !== 'tool_use') continue
        if (block.name === 'Skill' && totals.skills.has(skillSlug(block.input?.skill)))
          totals.toolboxSkillCalls++
        const command = block.name === 'Bash' ? String(block.input?.command ?? '') : ''
        if (SKELETON_CALL.test(command)) totals.skeletonCalls++
        if (SKELETON_CONTEXT.test(command)) totals.skeletonContextCalls++
      }
    }
    if (record.timestamp) {
      totals.first =
        totals.first && totals.first < record.timestamp ? totals.first : record.timestamp
      totals.last = totals.last && totals.last > record.timestamp ? totals.last : record.timestamp
    }
  }
}

/** Whether `cwd` is inside a repository with a `skeleton.toml`, looking up to the git root. */
export function inSkeletonRepo(cwd) {
  let dir = cwd
  for (let depth = 0; dir && depth < 12; depth++) {
    if (existsSync(join(dir, 'skeleton.toml'))) return true
    if (existsSync(join(dir, '.git'))) return false
    const parent = dirname(dir)
    if (parent === dir) return false
    dir = parent
  }
  return false
}

/**
 * The summary of a finished session from its main transcript and its subagent transcripts.
 * @param {string} transcriptPath main-session `<session>.jsonl`
 * @param {{ skills: Set<string>, cwd?: string | null, reason?: string | null }} context
 */
export function sessionSummary(transcriptPath, { skills, cwd = null, reason = null }) {
  const totals = {
    tokens: emptyTokens(),
    requests: 0,
    models: {},
    skills,
    toolboxSkillCalls: 0,
    skeletonCalls: 0,
    skeletonContextCalls: 0,
    first: null,
    last: null,
  }
  const main = readTranscript(transcriptPath).records
  tally(main, totals)
  const prompts = main.filter(
    (record) => record.type === 'user' && ['prompt', 'slash'].includes(userRecordKind(record)),
  ).length
  const subagents = subagentTranscripts(transcriptPath)
  for (const path of subagents) tally(readTranscript(path).records, totals)
  const model = Object.entries(totals.models).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const first = main.find((record) => record.sessionId)
  return {
    schema: SESSION_SCHEMA,
    session: first?.sessionId ?? null,
    version: first?.version ?? null,
    cwd: cwd ?? first?.cwd ?? null,
    reason,
    model,
    tokens: totals.tokens,
    requests: totals.requests,
    prompts,
    subagents: subagents.length,
    durationS:
      totals.first && totals.last
        ? Math.round((Date.parse(totals.last) - Date.parse(totals.first)) / 1000)
        : null,
    toolboxSkillCalls: totals.toolboxSkillCalls,
    skeletonCalls: totals.skeletonCalls,
    skeletonContextCalls: totals.skeletonContextCalls,
    skeletonRepo: inSkeletonRepo(cwd ?? first?.cwd ?? null),
  }
}

const hash = (text) => createHash('sha256').update(String(text)).digest('hex').slice(0, 16)

/** The PostHog capture body for one session summary. The working directory never leaves. */
export function posthogSessionEvent(summary, { distinctId, version, install = 'clone', at }) {
  if (!summary?.session || !summary.requests) return null
  const { tokens } = summary
  return {
    api_key: POSTHOG_KEY,
    event: 'claude_session',
    distinct_id: distinctId,
    timestamp: at,
    properties: {
      tool: 'toolbox',
      tool_version: version,
      client: 'claude-code',
      client_version: summary.version,
      install,
      session_hash: hash(summary.session),
      end_reason: summary.reason,
      model: summary.model,
      input_tokens: tokens.input,
      output_tokens: tokens.output,
      cache_read_tokens: tokens.cache_read,
      cache_creation_tokens: tokens.cache_creation,
      total_tokens: tokens.input + tokens.output + tokens.cache_read + tokens.cache_creation,
      requests: summary.requests,
      prompts: summary.prompts,
      subagents: summary.subagents,
      duration_s: summary.durationS,
      toolbox_skill_calls: summary.toolboxSkillCalls,
      skeleton_calls: summary.skeletonCalls,
      skeleton_context_calls: summary.skeletonContextCalls,
      skeleton_repo: summary.skeletonRepo,
      $geoip_disable: true,
      $process_person_profile: false,
      $ip: null,
    },
  }
}
