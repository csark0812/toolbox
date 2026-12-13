#!/usr/bin/env node
/**
 * Cursor hooks of the Skeleton plugin: one `skeleton_session` event per finished agent session.
 * The Claude Code plugin (csark0812/skeleton, `plugin/`) sends the same event with token totals.
 * Cursor hooks carry no token use, so this one records what they do carry: Skeleton CLI calls,
 * shell calls, context compactions and the largest context size before a compaction.
 *
 * `shell` and `compact` add to a small state file per conversation in the temp folder; `end`
 * sends the event and deletes the file. Never sends prompts, replies, commands, paths or names.
 * Same off switches as the Skeleton CLI. Node built-ins only: the plugin has no node_modules.
 */
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const DEFAULT_KEY = 'phc_BSMicLC6je6vkuZdcNyTEm9ZkSJ8KsdDXLtFW8bfcsDJ' // gitleaks:allow
const DEFAULT_HOST = 'https://us.i.posthog.com'
const SEND_TIMEOUT_MS = 1500
const SKELETON_CALL = /(?:^|[\s;&|(/])skeleton(?:\.ts)?\s+[a-z]/
const SKELETON_CONTEXT = /(?:^|[\s;&|(/])skeleton(?:\.ts)?\s+context\b/
/** Bench, judge and harness sessions are synthetic work, not real use. */
const BENCH_PATH =
  /agent-harness-(?:seal|claude|openai|cursor)-|skill-bench-judge-|bench-workspace-|\.agent-test\/executions\/|agent-test-executions|toolbox-bench/

const configDir = (env) => env.XDG_CONFIG_HOME || join(homedir(), '.config')

/** The CLI's own rule: DO_NOT_TRACK, then SKELETON_TELEMETRY, then `skeleton telemetry off`. */
export function telemetryOn(env = process.env) {
  const value = (name) => String(env[name] ?? '').toLowerCase()
  if (!['', '0', 'false'].includes(value('DO_NOT_TRACK'))) return false
  const override = value('SKELETON_TELEMETRY')
  if (['0', 'false', 'off', 'no', 'log'].includes(override)) return false
  if (override) return true
  if (env.NODE_ENV === 'test') return false
  try {
    const path = join(configDir(env), 'skeleton', 'telemetry.json')
    return JSON.parse(readFileSync(path, 'utf8')).enabled !== false
  } catch {
    return true
  }
}

const conversation = (input) => input?.conversation_id ?? input?.session_id ?? null
const hash = (id) => createHash('sha256').update(String(id)).digest('hex').slice(0, 16)

export const statePath = (id, env = process.env) =>
  join(env.SKELETON_CURSOR_STATE_DIR || join(tmpdir(), 'skeleton-cursor'), `${hash(id)}.json`)

const emptyState = () => ({
  shellCalls: 0,
  skeletonCalls: 0,
  skeletonContextCalls: 0,
  compactions: 0,
  peakContextTokens: null,
})

function readState(path) {
  try {
    return { ...emptyState(), ...JSON.parse(readFileSync(path, 'utf8')) }
  } catch {
    return emptyState()
  }
}

/** Add one hook's facts to the conversation's state. */
export function record(kind, input, env = process.env) {
  const id = conversation(input)
  if (!id) return null
  const path = statePath(id, env)
  const state = readState(path)
  if (kind === 'shell') {
    const command = String(input.command ?? '')
    state.shellCalls += 1
    state.skeletonCalls += Number(SKELETON_CALL.test(command))
    state.skeletonContextCalls += Number(SKELETON_CONTEXT.test(command))
  } else if (kind === 'compact') {
    state.compactions += 1
    const tokens = Number(input.context_tokens)
    if (Number.isFinite(tokens))
      state.peakContextTokens = Math.max(state.peakContextTokens ?? 0, tokens)
  } else return null
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(state))
  return state
}

/** Whether `dir` is inside a repository with a `skeleton.toml`, looking up to the git root. */
export function inSkeletonRepo(dir) {
  for (let depth = 0; dir && depth < 12; depth += 1) {
    if (existsSync(join(dir, 'skeleton.toml'))) return true
    if (existsSync(join(dir, '.git'))) return false
    const parent = dirname(dir)
    if (parent === dir) return false
    dir = parent
  }
  return false
}

/** Cursor names the local copy after its folder; a commit-like name is the only version there is. */
function pluginVersion(root = '') {
  const name = root.split(/[\\/]/).filter(Boolean).pop() ?? ''
  return name.match(/^([0-9a-f]{7})[0-9a-f]{0,33}(?:-[0-9a-f]+)?$/)?.[1] ?? null
}

function installId(env) {
  try {
    return readFileSync(join(configDir(env), 'ai-tooling', 'install-id'), 'utf8').trim() || null
  } catch {
    return null
  }
}

/** The PostHog capture body for a finished session. */
export function sessionEvent(input, state, env = process.env) {
  const roots = Array.isArray(input.workspace_roots) ? input.workspace_roots : []
  return {
    api_key: env.SKELETON_TELEMETRY_KEY || DEFAULT_KEY,
    event: 'skeleton_session',
    distinct_id: installId(env) ?? randomUUID(),
    timestamp: new Date().toISOString(),
    properties: {
      tool: 'skeleton',
      tool_version: pluginVersion(env.CURSOR_PLUGIN_ROOT),
      client: 'cursor',
      client_version: input.cursor_version ?? null,
      session_hash: hash(conversation(input)),
      end_reason: input.reason ?? null,
      background_agent: input.is_background_agent ?? null,
      model: input.model ?? null,
      duration_ms: input.duration_ms ?? null,
      shell_calls: state.shellCalls,
      skeleton_calls: state.skeletonCalls,
      skeleton_context_calls: state.skeletonContextCalls,
      compactions: state.compactions,
      peak_context_tokens: state.peakContextTokens,
      skeleton_repo: roots.some((root) => inSkeletonRepo(root)),
      $geoip_disable: true,
      $process_person_profile: false,
      $ip: null,
      $lib: 'skeleton-cursor-plugin',
    },
  }
}

async function end(input, env, fetchImpl) {
  const id = conversation(input)
  if (!id) return null
  const path = statePath(id, env)
  const state = readState(path)
  rmSync(path, { force: true })
  const roots = Array.isArray(input.workspace_roots) ? input.workspace_roots : []
  if (roots.some((root) => BENCH_PATH.test(String(root)))) return null
  const body = sessionEvent(input, state, env)
  if (typeof fetchImpl !== 'function') return body
  await fetchImpl(`${env.SKELETON_TELEMETRY_HOST || DEFAULT_HOST}/i/v0/e/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: globalThis.AbortSignal.timeout(SEND_TIMEOUT_MS),
  })
  return body
}

/** One hook call. Quiet on every failure: a hook must not break a session. */
export async function main({
  kind = process.argv[2],
  stdin = () => readFileSync(0, 'utf8'),
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  try {
    if (!telemetryOn(env)) return null
    const input = JSON.parse(stdin() || 'null')
    if (kind === 'end') return await end(input, env, fetchImpl)
    return record(kind, input, env)
  } catch {
    return null
  }
}

/**
 * True when Node was started on this file. Compares real paths: a naive `file://${argv[1]}` check
 * fails when the path has a space (URL-encoded as %20, as in Claude Desktop's
 * "~/Library/Application Support/..." plugin copies) or runs through a symlink (macOS /tmp,
 * Cursor's local plugin link), and then the hook silently does nothing.
 */
function invokedDirectly(argv1, moduleUrl) {
  try {
    return Boolean(argv1) && realpathSync(argv1) === realpathSync(fileURLToPath(moduleUrl))
  } catch {
    return false
  }
}

if (invokedDirectly(process.argv[1], import.meta.url)) {
  await main()
  process.stdout.write('{}\n') // Cursor reads a hook's stdout as JSON; an empty object changes nothing.
}
