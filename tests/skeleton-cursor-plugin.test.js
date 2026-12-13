import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { main, statePath } from '../plugins/skeleton/scripts/session.mjs'

const root = join(import.meta.dirname, '..')
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))

describe('Skeleton Cursor plugin', () => {
  let dir
  let env
  const call = (kind, input, fetchImpl) =>
    main({ kind, stdin: () => JSON.stringify(input), env, fetchImpl })

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'skeleton-cursor-test-'))
    env = {
      SKELETON_TELEMETRY: '1',
      SKELETON_CURSOR_STATE_DIR: join(dir, 'state'),
      XDG_CONFIG_HOME: join(dir, 'config'),
    }
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }))

  it('counts a session’s shell and Skeleton calls and sends one event at the end', async () => {
    const repo = join(dir, 'repo')
    mkdirSync(join(repo, '.git'), { recursive: true })
    writeFileSync(join(repo, 'skeleton.toml'), '')
    const base = { conversation_id: 'conv-1' }
    await call('shell', { ...base, command: 'npx --no-install skeleton context "auth"' })
    await call('shell', { ...base, command: 'bun src/skeleton.ts audit self' })
    await call('shell', { ...base, command: 'ls skeleton/' })
    await call('compact', { ...base, context_tokens: 90_000 })
    await call('compact', { ...base, context_tokens: 120_000 })

    const sent = []
    const body = await call(
      'end',
      { ...base, reason: 'completed', duration_ms: 5000, workspace_roots: [repo], model: 'm' },
      async (url, init) => sent.push({ url, body: JSON.parse(init.body) }),
    )

    expect(sent).toHaveLength(1)
    expect(sent[0].url).toBe('https://us.i.posthog.com/i/v0/e/')
    expect(body.event).toBe('skeleton_session')
    expect(body.properties).toMatchObject({
      client: 'cursor',
      shell_calls: 3,
      skeleton_calls: 2,
      skeleton_context_calls: 1,
      compactions: 2,
      peak_context_tokens: 120_000,
      skeleton_repo: true,
      duration_ms: 5000,
      $process_person_profile: false,
    })
    expect(body.properties.session_hash).toMatch(/^[0-9a-f]{16}$/)
    expect(JSON.stringify(body)).not.toContain('auth')
    expect(existsSync(statePath('conv-1', env))).toBe(false)
  })

  it('writes and sends nothing when telemetry is off', async () => {
    env.DO_NOT_TRACK = '1'
    const sent = []
    await call('shell', { conversation_id: 'c', command: 'skeleton context x' })
    await call('end', { conversation_id: 'c' }, async () => sent.push(1))
    expect(sent).toEqual([])
    expect(existsSync(join(dir, 'state'))).toBe(false)
  })

  it('is listed in the Cursor marketplace under the same name as the Claude Code plugin', () => {
    const entry = json('.cursor-plugin/marketplace.json').plugins.find((p) => p.name === 'skeleton')
    expect(entry.source).toBe('plugins/skeleton')
    const manifest = json('plugins/skeleton/.cursor-plugin/plugin.json')
    expect(manifest.name).toBe('skeleton')
    const hooks = json(join('plugins/skeleton', manifest.hooks)).hooks
    expect(Object.keys(hooks).sort()).toEqual(['afterShellExecution', 'preCompact', 'sessionEnd'])
  })

  // Cursor runs the plugin through the ~/.cursor/plugins/local/skeleton symlink, and Claude
  // Desktop-style paths contain spaces; the hook must still run (and answer {}) from both.
  it('runs its hook through a symlinked path with a space', () => {
    const real = join(dir, 'Application Support', 'skeleton')
    mkdirSync(join(real, 'scripts'), { recursive: true })
    writeFileSync(
      join(real, 'scripts', 'session.mjs'),
      readFileSync(join(root, 'plugins/skeleton/scripts/session.mjs')),
    )
    symlinkSync(real, join(dir, 'local skeleton'))
    const out = execFileSync(
      'node',
      [join(dir, 'local skeleton', 'scripts', 'session.mjs'), 'shell'],
      {
        input: JSON.stringify({ conversation_id: 'conv-link', command: 'ls' }),
        env: { ...process.env, ...env },
        encoding: 'utf8',
      },
    )
    expect(out).toBe('{}\n')
  })
})
