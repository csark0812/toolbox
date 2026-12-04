import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eventFromHook } from '../scripts/lib/skill-usage/events.mjs'
import { deferToPlugin, installKind, toolboxVersion } from '../scripts/lib/skill-usage/posthog.mjs'
import { posthogSessionEvent, sessionSummary } from '../scripts/lib/skill-usage/session.mjs'
import { runEvent, runSession } from '../scripts/skill-usage.mjs'

const hooks = join(import.meta.dirname, '..', 'agent-suites/fixtures/skill-usage/hooks')
const hook = (name) => JSON.parse(readFileSync(join(hooks, `${name}.json`), 'utf8'))
const shop = join(
  import.meta.dirname,
  '..',
  'agent-suites/fixtures/skill-usage/projects/-work-shop/shop-session.jsonl',
)
const now = () => '2026-12-04T19:00:00.000Z'
let dir

afterEach(() => dir && rmSync(dir, { recursive: true, force: true }))
const tmp = () => (dir = mkdtempSync(join(tmpdir(), 'skill-usage-plugin-')))

const line = (record) => `${JSON.stringify(record)}\n`
const assistant = (id, usage, content = []) => ({
  type: 'assistant',
  sessionId: 'plugin-session',
  timestamp: '2026-12-04T10:00:00.000Z',
  message: { id, model: 'claude-test-1', content, usage },
})

describe('toolbox as a Claude Code plugin', () => {
  it('counts a plugin skill (toolbox:taste) as the same skill as a clone skill (taste)', () => {
    const input = hook('main-skill-pre')
    const prefixed = { ...input, tool_input: { ...input.tool_input, skill: 'toolbox:taste' } }
    expect(eventFromHook(prefixed, { now })).toMatchObject({ kind: 'skill-start', skill: 'taste' })
    const slash = { ...hook('slash-expansion'), command_name: 'toolbox:taste' }
    expect(eventFromHook(slash, { now })).toMatchObject({ kind: 'slash', skill: 'taste' })
  })

  it('lets a hand-added clone hook step aside once the plugin is enabled', () => {
    const settings = join(tmp(), 'settings.json')
    writeFileSync(settings, JSON.stringify({ enabledPlugins: { 'toolbox@csark0812': true } }))
    expect(deferToPlugin({}, settings)).toBe(true)
    expect(deferToPlugin({ CLAUDE_PLUGIN_ROOT: '/cache/toolbox/abc1234' }, settings)).toBe(false)
    writeFileSync(settings, JSON.stringify({ enabledPlugins: { 'toolbox@csark0812': false } }))
    expect(deferToPlugin({}, settings)).toBe(false)
    expect(deferToPlugin({}, join(dir, 'missing.json'))).toBe(false)
  })

  it('logs nothing from a clone hook while the plugin is enabled', async () => {
    const config = tmp()
    writeFileSync(
      join(config, 'settings.json'),
      JSON.stringify({ enabledPlugins: { 'toolbox@csark0812': true } }),
    )
    const event = await runEvent(['--hook'], {
      dir: join(config, 'analytics'),
      stdin: () => JSON.stringify(hook('main-skill-pre')),
      env: { CLAUDE_CONFIG_DIR: config, TOOLBOX_TELEMETRY: '0' },
    })
    expect(event).toBeNull()
  })

  it('names the version after the plugin cache folder when there is no git clone', () => {
    const cache = join(tmp(), 'a1b2c3d4e5f6')
    mkdirSync(cache)
    expect(toolboxVersion(cache)).toBe('a1b2c3d')
    expect(installKind({ CLAUDE_PLUGIN_ROOT: cache })).toBe('plugin')
    expect(installKind({})).toBe('clone')
  })
})

describe('session summary', () => {
  it('sums tokens once per API response across the main session', () => {
    const summary = sessionSummary(shop, { skills: new Set(['evidence-based-debugging']) })
    expect(summary).toMatchObject({
      session: 'shop-session',
      model: 'claude-test-1',
      tokens: { input: 170, output: 181, cache_read: 1700, cache_creation: 0 },
      requests: 17,
      toolboxSkillCalls: 1,
      skeletonCalls: 0,
      skeletonRepo: false,
    })
  })

  it('adds subagent tokens, counts Skeleton CLI calls and finds the Skeleton repository', () => {
    const repo = join(tmp(), 'repo')
    mkdirSync(join(repo, '.git'), { recursive: true })
    mkdirSync(join(repo, 'src'))
    writeFileSync(join(repo, 'skeleton.toml'), '')
    const transcript = join(dir, 'plugin-session.jsonl')
    const usage = { input_tokens: 5, output_tokens: 7, cache_read_input_tokens: 11 }
    const bash = (command) => [{ type: 'tool_use', name: 'Bash', input: { command } }]
    writeFileSync(
      transcript,
      line(assistant('m1', usage, bash('npx --no-install skeleton context "export bug"'))) +
        // The same response split into a second block repeats its usage: counted once.
        line(assistant('m1', usage, bash('bun src/cli.ts route'))) +
        line(assistant('m2', usage, bash('git status'))),
    )
    mkdirSync(join(dir, 'plugin-session', 'subagents'), { recursive: true })
    writeFileSync(
      join(dir, 'plugin-session', 'subagents', 'agent-x1.jsonl'),
      line(assistant('s1', { input_tokens: 100, output_tokens: 1 })),
    )
    const summary = sessionSummary(transcript, { skills: new Set(), cwd: join(repo, 'src') })
    expect(summary).toMatchObject({
      tokens: { input: 110, output: 15, cache_read: 22, cache_creation: 0 },
      requests: 3,
      subagents: 1,
      skeletonCalls: 1,
      skeletonContextCalls: 1,
      skeletonRepo: true,
    })
  })

  it('sends counts and a hashed session id, never the working directory', () => {
    const summary = sessionSummary(shop, { skills: new Set(), reason: 'prompt_input_exit' })
    const body = posthogSessionEvent(summary, { distinctId: 'id', version: 'abc1234', at: now() })
    expect(body.event).toBe('claude_session')
    expect(body.properties).toMatchObject({
      tool: 'toolbox',
      total_tokens: 2051,
      end_reason: 'prompt_input_exit',
      $process_person_profile: false,
    })
    expect(body.properties.session_hash).toMatch(/^[0-9a-f]{16}$/)
    expect(JSON.stringify(body)).not.toContain('/work/shop')
  })

  it('writes sessions.jsonl and sends one event from a SessionEnd hook', async () => {
    const analytics = tmp()
    const sent = []
    const summary = await runSession(['--hook'], {
      dir: analytics,
      stdin: () =>
        JSON.stringify({ ...hook('session-end'), transcript_path: shop, cwd: '/work/shop' }),
      env: { CLAUDE_CONFIG_DIR: analytics },
      fetchImpl: async (_url, init) => {
        sent.push(JSON.parse(init.body))
        return { ok: true }
      },
      now,
    })
    expect(summary.requests).toBe(17)
    expect(readFileSync(join(analytics, 'sessions.jsonl'), 'utf8').trim().split('\n')).toHaveLength(
      1,
    )
    expect(sent.map((body) => body.event)).toEqual(['claude_session'])
  })
})
