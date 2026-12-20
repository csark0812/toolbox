import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_OTHER_CAP,
  DEFAULT_SEARCH_CAP,
  capOutput,
  isSearchCommand,
} from '../scripts/bash-output-cap.mjs'

const root = join(import.meta.dirname, '..')
const dir = () => mkdtempSync(join(tmpdir(), 'cap-test-'))
const event = (command, stdout, extra = {}) => ({
  tool_name: 'Bash',
  tool_use_id: 'toolu_1',
  tool_input: { command },
  tool_response: { stdout, stderr: '', interrupted: false, isImage: false, ...extra },
})

describe('bash output cap', () => {
  it('classifies searches and diffs', () => {
    for (const c of [
      'rg foo',
      'cd x && grep -rn a .',
      'git diff main',
      'git log -p',
      'find . -name x',
      'ls | xargs grep a',
    ]) {
      expect(isSearchCommand(c), c).toBe(true)
    }
    for (const c of ['bun test', 'npm run build', 'echo grepping', 'git status']) {
      expect(isSearchCommand(c), c).toBe(false)
    }
  })

  it('leaves short output alone', () => {
    expect(
      capOutput(event('rg foo', 'a'.repeat(DEFAULT_SEARCH_CAP)), { env: {}, dir: dir() }),
    ).toBeNull()
  })

  it('keeps the head of a long search, saves the full output, and says where', () => {
    const out = 'x'.repeat(DEFAULT_SEARCH_CAP) + 'TAIL'
    const d = dir()
    const result = capOutput(event('rg foo', out), { env: {}, dir: d }).hookSpecificOutput
    expect(result.hookEventName).toBe('PostToolUse')
    const { stdout, interrupted, isImage } = result.updatedToolOutput
    expect(interrupted).toBe(false)
    expect(isImage).toBe(false)
    expect(stdout).not.toContain('TAIL')
    const file = join(d, 'toolu_1.txt')
    expect(stdout).toContain(file)
    expect(readFileSync(file, 'utf8')).toBe(out)
  })

  it('keeps head and tail of other long output, so test failures at the end survive', () => {
    const out = 'HEAD' + 'x'.repeat(DEFAULT_OTHER_CAP * 2) + 'FAILED 3 tests'
    const { stdout } = capOutput(event('bun test', out), { env: {}, dir: dir() }).hookSpecificOutput
      .updatedToolOutput
    expect(stdout).toContain('HEAD')
    expect(stdout).toContain('FAILED 3 tests')
    expect(stdout.length).toBeLessThan(DEFAULT_OTHER_CAP + 400)
  })

  it('honours the off switch, custom limits, images and other tools', () => {
    const long = 'x'.repeat(DEFAULT_OTHER_CAP + 1)
    expect(
      capOutput(event('bun test', long), { env: { TOOLBOX_OUTPUT_CAP: '0' }, dir: dir() }),
    ).toBeNull()
    expect(
      capOutput(event('bun test', long), {
        env: { TOOLBOX_OUTPUT_CAP_OTHER: '99999' },
        dir: dir(),
      }),
    ).toBeNull()
    expect(
      capOutput(event('bun test', long, { isImage: true }), { env: {}, dir: dir() }),
    ).toBeNull()
    expect(
      capOutput({ ...event('x', long), tool_name: 'Read' }, { env: {}, dir: dir() }),
    ).toBeNull()
  })

  it('is registered as a plugin PostToolUse hook on Bash', () => {
    const hooks = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8')).hooks
    const entry = hooks.PostToolUse.find((h) => h.matcher === 'Bash')
    expect(entry.hooks[0].command).toContain('scripts/bash-output-cap.mjs')
    expect(entry.hooks[0].async).toBeUndefined()
  })
})
