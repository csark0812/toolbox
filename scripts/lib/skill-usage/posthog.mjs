// Sends toolbox events to the shared "AI Tooling" PostHog project, so skill use can be charted
// across machines next to Skeleton's own events. Feedback events are built in ../feedback/store.mjs,
// design events in ../design/log.mjs.
//
// What leaves the machine for a skill call: the toolbox skill name, how it was called (main session, subagent or
// typed), the subagent type, the toolbox commit and a hashed session id. Never prompts, args,
// paths, repository names or skills that are not toolbox skills. Events are personless, IP and
// GeoIP are dropped. Off with DO_NOT_TRACK=1 or TOOLBOX_TELEMETRY=0.
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'

/** Write-only project key of the shared "AI Tooling" project (safe to ship; it cannot read). */
export const POSTHOG_KEY = 'phc_BSMicLC6je6vkuZdcNyTEm9ZkSJ8KsdDXLtFW8bfcsDJ'
export const POSTHOG_HOST = process.env.TOOLBOX_POSTHOG_HOST || 'https://us.i.posthog.com'
const TIMEOUT_MS = 1500
const KINDS = { 'skill-start': 'start', slash: 'slash', 'skill-failed': 'failed' }

/** False when the user opted out with DO_NOT_TRACK=1 or TOOLBOX_TELEMETRY=0 (or false/off). */
export function telemetryEnabled(env = process.env) {
  const off = (value) => ['1', 'true', 'yes'].includes(String(value ?? '').toLowerCase())
  const disabled = (value) =>
    ['0', 'false', 'off', 'no'].includes(String(value ?? '').toLowerCase())
  return !off(env.DO_NOT_TRACK) && !disabled(env.TOOLBOX_TELEMETRY)
}

const hash = (text) => createHash('sha256').update(String(text)).digest('hex').slice(0, 16)

/**
 * The machine id shared by AI tooling (Skeleton and toolbox), only if the user opted in and a tool
 * created `~/.config/ai-tooling/install-id`. Otherwise a fresh id per event, as Skeleton does.
 */
export function distinctId(path = join(homedir(), '.config', 'ai-tooling', 'install-id')) {
  try {
    if (existsSync(path)) {
      const id = readFileSync(path, 'utf8').trim()
      if (id) return id
    }
  } catch {
    // Unreadable: fall through to an anonymous id.
  }
  return randomUUID()
}

/**
 * Short commit of this toolbox clone, or null. In the plugin cache there is no `.git`: Claude Code
 * names the cached copy after the commit (`cache/<marketplace>/toolbox/<sha>/`), so that name is
 * used when it looks like a commit.
 */
export function toolboxVersion(root) {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    const name = basename(root)
    return /^[0-9a-f]{7,40}$/.test(name) ? name.slice(0, 7) : null
  }
}

/** How this copy of toolbox runs: `plugin` from the Claude Code plugin cache, else `clone`. */
export const installKind = (env = process.env) => (env.CLAUDE_PLUGIN_ROOT ? 'plugin' : 'clone')

/**
 * The same for a script Claude runs from Bash, where CLAUDE_PLUGIN_ROOT is unset, so its path tells.
 */
export const installOf = (script, env = process.env) =>
  /\/plugins?[/_]/.test(script) ? 'plugin' : installKind(env)

/**
 * True when a hook runs from a clone (hand-added to settings.json) while the toolbox plugin is
 * enabled in the user's settings. The plugin's own hooks log the same event, so the clone's hook
 * steps aside and nothing is counted twice while both are installed.
 */
export function deferToPlugin(
  env = process.env,
  settingsPath = join(env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'settings.json'),
) {
  if (installKind(env) === 'plugin') return false
  try {
    const enabled = JSON.parse(readFileSync(settingsPath, 'utf8')).enabledPlugins ?? {}
    return Object.entries(enabled).some(([id, on]) => id.startsWith('toolbox@') && on === true)
  } catch {
    return false
  }
}

/**
 * The PostHog capture body for one logged event, or null when it is not a toolbox skill call.
 * @param {object} event from eventFromHook
 * @param {{ skills: Set<string>, distinctId: string, version: string | null, install?: string }} context
 */
export function posthogEvent(event, { skills, distinctId, version, install = 'clone' }) {
  const kind = KINDS[event?.kind]
  if (!kind || !skills.has(event.skill)) return null
  return captureBody('toolbox_skill_call', event, {
    distinctId,
    version,
    install,
    properties: {
      skill: event.skill,
      kind,
      origin: kind === 'slash' ? 'slash' : event.agentId ? 'subagent' : 'main',
      agent_type: event.agentType ?? null,
    },
  })
}

/** A capture body with the properties every toolbox event shares: personless, no IP, no location. */
export function captureBody(name, event, { distinctId, version, install = 'clone', properties }) {
  return {
    api_key: POSTHOG_KEY,
    event: name,
    distinct_id: distinctId,
    timestamp: event.at,
    properties: {
      tool: 'toolbox',
      tool_version: version,
      client: 'claude-code',
      install,
      ...properties,
      session_hash: event.session ? hash(event.session) : null,
      $geoip_disable: true,
      $process_person_profile: false,
      $ip: null,
    },
  }
}

/** POST one event. Resolves false on any failure or after the timeout; never throws. */
export async function sendToPosthog(
  body,
  { fetchImpl = globalThis.fetch, host = POSTHOG_HOST } = {},
) {
  if (!body || typeof fetchImpl !== 'function') return false
  try {
    const response = await fetchImpl(`${host}/i/v0/e/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return response.ok
  } catch {
    return false
  }
}
