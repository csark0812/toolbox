import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { classify, parseWorktreeList, renderSweep, sweep } from '../scripts/lib/worktree-sweep.mjs'

const DAY = 86_400_000
const NOW = Date.parse('2026-12-04T12:00:00Z')
let dir

afterEach(() => dir && rmSync(dir, { recursive: true, force: true }))

const git = (cwd, ...args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
  })

// Age every file git and the sweep read for activity, so the worktree looks idle.
const age = (repo, wt, days) => {
  const t = (NOW - days * DAY) / 1000
  const admin = join(repo, '.git', 'worktrees', wt.split('/').pop())
  for (const p of [
    wt,
    join(wt, '.git'),
    ...['HEAD', 'index', 'logs/HEAD', 'ORIG_HEAD'].map((f) => join(admin, f)),
  ]) {
    if (existsSync(p)) utimesSync(p, t, t)
  }
}

function fixture() {
  dir = mkdtempSync(join(tmpdir(), 'worktree-sweep-'))
  const repo = join(dir, 'Repositories', 'app')
  mkdirSync(repo, { recursive: true })
  git(repo, 'init', '-q', '-b', 'main')
  writeFileSync(join(repo, '.gitignore'), 'ios/build/\n.env\n')
  writeFileSync(join(repo, 'a.txt'), 'a\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-qm', 'init')
  const add = (name, ...extra) => {
    const path = join(repo, '.claude', 'worktrees', name)
    git(repo, 'worktree', 'add', '-q', ...extra, path)
    return path
  }
  return { repo, add }
}

describe('worktree sweep', () => {
  it('parses porcelain output, main first', () => {
    const list = parseWorktreeList(
      'worktree /r\nHEAD abc\nbranch refs/heads/main\n\nworktree /r/w\nHEAD def\ndetached\nlocked agent\n\nworktree /gone\nHEAD 123\nbranch refs/heads/x\nprunable gitdir file points to non-existent location\n',
    )
    expect(list.map((w) => [w.path, w.main, w.branch, w.detached, w.locked, w.prunable])).toEqual([
      ['/r', true, 'main', false, false, false],
      ['/r/w', false, null, true, true, false],
      ['/gone', false, 'x', false, false, true],
    ])
  })

  it('never removes active, locked or in-use worktrees', () => {
    const base = { changes: [], orphanCommits: 0, lastActivity: NOW - 10 * DAY }
    expect(classify({ ...base, lastActivity: NOW - DAY }, { idleDays: 3, now: NOW }).action).toBe(
      'keep',
    )
    expect(classify({ ...base, locked: true }, { idleDays: 3, now: NOW }).action).toBe('keep')
    expect(classify({ ...base, busy: true }, { idleDays: 3, now: NOW }).action).toBe('keep')
    expect(classify(base, { idleDays: 3, now: NOW }).action).toBe('remove')
  })

  it('holds idle worktrees with uncommitted changes or detached-only commits', () => {
    const base = { changes: [], orphanCommits: 0, lastActivity: NOW - 10 * DAY }
    expect(
      classify({ ...base, changes: [{ code: '??', path: 'x' }] }, { idleDays: 3, now: NOW }),
    ).toEqual({
      action: 'hold',
      reasons: ['1 uncommitted change(s)'],
    })
    expect(classify({ ...base, orphanCommits: 2 }, { idleDays: 3, now: NOW }).action).toBe('hold')
    expect(
      classify({ ...base, localFiles: ['.env.local'] }, { idleDays: 3, now: NOW }).reasons,
    ).toEqual(['1 ignored local file(s): .env.local'])
  })

  it('removes idle clean worktrees, keeps their branches, holds dirty ones and clears their build output', () => {
    const { repo, add } = fixture()
    const clean = add('clean', '-b', 'agent-clean')
    writeFileSync(join(clean, 'b.txt'), 'b\n')
    git(clean, 'add', '.')
    git(clean, 'commit', '-qm', 'unpushed work')
    symlinkSync(repo, join(clean, 'node_modules')) // untracked symlink: noise, not work
    mkdirSync(join(clean, 'ios', 'build'), { recursive: true })

    const dirty = add('dirty', '-b', 'agent-dirty')
    writeFileSync(join(dirty, 'draft.txt'), 'unsaved\n')
    mkdirSync(join(dirty, 'ios', 'build'), { recursive: true })
    writeFileSync(join(dirty, 'ios', 'build', 'big.o'), 'x')

    const detached = add('detached', '--detach')
    writeFileSync(join(detached, 'c.txt'), 'c\n')
    git(detached, 'add', '.')
    git(detached, 'commit', '-qm', 'only reachable from this HEAD')

    const secrets = add('secrets', '-b', 'agent-secrets')
    writeFileSync(join(secrets, '.env'), 'TOKEN=only-copy\n')

    const fresh = add('fresh', '-b', 'agent-fresh')
    for (const wt of [clean, dirty, detached, secrets]) age(repo, wt, 10)

    const roots = [join(dir, 'Repositories')]
    const dry = sweep({ roots, idleDays: 3, now: NOW, cwds: [], sizes: false })
    const action = (r, p) => r.entries.find((e) => e.path.endsWith(p)).action
    expect(action(dry, 'clean')).toBe('remove')
    expect(action(dry, 'dirty')).toBe('hold')
    expect(action(dry, 'detached')).toBe('hold')
    expect(action(dry, 'secrets')).toBe('hold')
    expect(action(dry, 'fresh')).toBe('keep')
    expect(existsSync(clean)).toBe(true) // dry run changes nothing

    const busy = sweep({ roots, idleDays: 3, now: NOW, cwds: [join(clean, 'ios')], sizes: false })
    expect(action(busy, 'clean')).toBe('keep')

    const done = sweep({ roots, idleDays: 3, now: NOW, cwds: [], sizes: false, apply: true })
    expect(done.errors).toEqual([])
    expect(existsSync(clean)).toBe(false)
    expect(git(repo, 'branch', '--list', 'agent-clean').trim()).toBe('agent-clean')
    expect(existsSync(join(dirty, 'draft.txt'))).toBe(true)
    expect(existsSync(join(dirty, 'ios', 'build'))).toBe(false)
    expect(existsSync(detached)).toBe(true)
    expect(existsSync(fresh)).toBe(true)
    expect(git(repo, 'worktree', 'list')).not.toContain('/clean')
    expect(renderSweep(done)).toContain('Held 3 idle worktrees')
  })
})
