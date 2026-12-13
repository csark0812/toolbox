import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eventFromHook } from '../scripts/lib/skill-usage/events.mjs'
import { deferToPlugin, installKind, toolboxVersion } from '../scripts/lib/skill-usage/posthog.mjs'
import { runEvent } from '../scripts/skill-usage.mjs'

const hooks = join(import.meta.dirname, '..', 'agent-suites/fixtures/skill-usage/hooks')
const hook = (name) => JSON.parse(readFileSync(join(hooks, `${name}.json`), 'utf8'))
const now = () => '2026-12-04T19:00:00.000Z'
let dir

afterEach(() => dir && rmSync(dir, { recursive: true, force: true }))
const tmp = () => (dir = mkdtempSync(join(tmpdir(), 'skill-usage-plugin-')))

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

  // Claude Desktop runs account-synced plugins from "~/Library/Application Support/...": a space,
  // which import.meta.url encodes as %20. The hook must still run there, and through a symlink.
  it('logs a hook event when the plugin path has a space or runs through a symlink', () => {
    const base = tmp()
    const plugin = join(base, 'Application Support', 'toolbox')
    mkdirSync(join(plugin, 'scripts'), { recursive: true })
    cpSync(join(import.meta.dirname, '..', 'scripts'), join(plugin, 'scripts'), { recursive: true })
    symlinkSync(plugin, join(base, 'linked'))
    for (const root of [plugin, join(base, 'linked')]) {
      const analytics = join(base, `analytics-${root === plugin ? 'space' : 'link'}`)
      execFileSync('node', [join(root, 'scripts', 'skill-usage.mjs'), 'event', '--hook'], {
        input: JSON.stringify(hook('main-skill-pre')),
        env: {
          ...process.env,
          CLAUDE_PLUGIN_ROOT: root,
          TOOLBOX_ANALYTICS_DIR: analytics,
          TOOLBOX_TELEMETRY: '0',
        },
      })
      const logged = readFileSync(join(analytics, 'events.jsonl'), 'utf8').trim().split('\n')
      expect(logged.map((line) => JSON.parse(line).kind)).toEqual(['skill-start'])
    }
  })
})
