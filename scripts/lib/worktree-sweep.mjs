// Find stale git worktrees that agents left behind and decide what is safe to remove.
// Every decision is made from facts that git and the file system report; nothing is guessed.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync, statSync, statfsSync } from 'node:fs'
import { isAbsolute, join, resolve, sep } from 'node:path'

const DAY_MS = 86_400_000

// Untracked entries that are tooling noise, not work. A `node_modules` symlink is not matched by a
// `node_modules/` ignore rule, so git reports it as untracked.
const NOISE = [/(^|\/)node_modules\/?$/, /(^|\/)\.DS_Store$/]

// Ignored paths that tools regenerate. Any other ignored file (a `.env`, a local database, run
// output) may be the only copy of something, so a worktree that has one is held, not removed.
const REGENERABLE = new Set([
  'node_modules',
  'build',
  'dist',
  'out',
  'target',
  '.expo',
  '.next',
  '.turbo',
  '.cache',
  '.parcel-cache',
  'coverage',
  'Pods',
  'DerivedData',
  '.gradle',
  '.build',
  '.swiftpm',
  'xcuserdata',
  '.cxx',
  '__pycache__',
  '.venv',
  'venv',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
  '.godot',
  'bin',
  'obj',
  'test-results',
  'playwright-report',
  '.nx',
  '.skeleton',
  '.agent-test',
  '_agent',
  '.probe',
  '.DS_Store',
])
const regenerable = (path) =>
  path
    .replace(/\/$/, '')
    .split('/')
    .some((seg) => REGENERABLE.has(seg)) ||
  /(\.(log|tsbuildinfo)|_cache)$/.test(path) ||
  /(^|\/)\.maestro\/output\/?$/.test(path)

// Regenerable build output. Removed only from idle worktrees, and only when git ignores the path.
export const CACHE_DIRS = [
  'ios/build',
  'android/build',
  'android/app/build',
  'android/.gradle',
  '.expo',
  '.build',
  'DerivedData',
]

const git = (cwd, args) =>
  execFileSync('git', ['--no-optional-locks', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

/** Main repositories (a `.git` directory) at most `depth` levels below each root. */
export function findRepos(roots, depth = 2) {
  const repos = new Set()
  const walk = (dir, left) => {
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    if (entries.some((e) => e.name === '.git' && e.isDirectory())) {
      repos.add(dir)
      return
    }
    if (left === 0) return
    for (const e of entries) {
      if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') {
        walk(join(dir, e.name), left - 1)
      }
    }
  }
  for (const root of roots) walk(resolve(root), depth)
  return [...repos].sort()
}

/** Parse `git worktree list --porcelain`. The first entry is the main worktree. */
export function parseWorktreeList(text) {
  const list = []
  for (const block of text.trim().split(/\n\n+/)) {
    const wt = { path: '', head: '', branch: null, detached: false, locked: false, prunable: false }
    for (const line of block.split('\n')) {
      const [key, ...rest] = line.split(' ')
      const value = rest.join(' ')
      if (key === 'worktree') wt.path = value
      else if (key === 'HEAD') wt.head = value
      else if (key === 'branch') wt.branch = value.replace(/^refs\/heads\//, '')
      else if (key === 'detached') wt.detached = true
      else if (key === 'locked') wt.locked = true
      else if (key === 'prunable') wt.prunable = true
      else if (key === 'bare') wt.bare = true
    }
    if (wt.path) list.push(wt)
  }
  return list.map((wt, i) => ({ ...wt, main: i === 0 }))
}

/** Working directories of running processes, so a worktree in use is never touched. */
export function processCwds() {
  try {
    const out = execFileSync('lsof', ['-a', '-d', 'cwd', '-Fn'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    })
    return out
      .split('\n')
      .filter((l) => l.startsWith('n/'))
      .map((l) => l.slice(1))
  } catch (error) {
    // lsof exits 1 when some processes cannot be read but still prints the rest.
    const out = String(error.stdout ?? '')
    return out
      .split('\n')
      .filter((l) => l.startsWith('n/'))
      .map((l) => l.slice(1))
  }
}

const inside = (child, parent) => child === parent || child.startsWith(parent + sep)

const mtime = (path) => {
  try {
    return statSync(path).mtimeMs
  } catch {
    return 0
  }
}

/** Collect the facts that decide a linked worktree's fate. */
export function worktreeFacts(wt, { cwds = [] } = {}) {
  const facts = { ...wt, busy: cwds.some((cwd) => inside(cwd, wt.path)) }
  if (wt.prunable || !existsSync(wt.path)) return { ...facts, missing: true }

  const status = git(wt.path, [
    'status',
    '--porcelain=v1',
    '--untracked-files=normal',
    '--ignored=traditional',
  ])
  const lines = status
    .split('\n')
    .filter(Boolean)
    .map((line) => ({ code: line.slice(0, 2), path: line.slice(3) }))
  const changes = lines
    .filter((c) => c.code !== '!!')
    .filter((c) => !(c.code === '??' && NOISE.some((re) => re.test(c.path))))
  const localFiles = lines.filter((c) => c.code === '!!' && !regenerable(c.path)).map((c) => c.path)

  // Commits only this worktree's HEAD can reach. A branch survives `git worktree remove`, so this
  // matters only for a detached HEAD.
  const orphanCommits = wt.detached
    ? Number(
        git(wt.path, [
          'rev-list',
          '--count',
          'HEAD',
          '--not',
          '--branches',
          '--remotes',
          '--tags',
        ]).trim(),
      )
    : 0
  let unpushed = null
  if (wt.branch) {
    try {
      unpushed = Number(git(wt.path, ['rev-list', '--count', 'HEAD', '--not', '--remotes']).trim())
    } catch {
      unpushed = null
    }
  }

  let adminDir = git(wt.path, ['rev-parse', '--git-dir']).trim()
  if (!isAbsolute(adminDir)) adminDir = resolve(wt.path, adminDir)
  const lastActivity = Math.max(
    mtime(wt.path),
    mtime(join(wt.path, '.git')),
    ...['HEAD', 'index', 'logs/HEAD', 'ORIG_HEAD', 'FETCH_HEAD'].map((f) =>
      mtime(join(adminDir, f)),
    ),
  )

  return { ...facts, changes, localFiles, orphanCommits, unpushed, lastActivity }
}

/**
 * keep   — in use, locked, or active within the idle window
 * hold   — idle but holds work that removal would lose (uncommitted changes, ignored files that
 *          are not build output, or commits only a detached HEAD reaches); a person decides
 * remove — idle, clean, and every commit is on a branch or remote that survives removal
 * prune  — the directory is already gone; `git worktree prune` drops the record
 */
export function classify(f, { idleDays, now }) {
  if (f.main) return { action: 'keep', reasons: ['main worktree'] }
  if (f.missing) return { action: 'prune', reasons: ['directory is gone'] }
  if (f.locked) return { action: 'keep', reasons: ['locked'] }
  if (f.busy) return { action: 'keep', reasons: ['a running process uses it'] }
  const idle = (now - f.lastActivity) / DAY_MS
  if (idle < idleDays) return { action: 'keep', reasons: [`active ${idle.toFixed(1)} days ago`] }
  const reasons = []
  if (f.changes.length) reasons.push(`${f.changes.length} uncommitted change(s)`)
  if (f.localFiles?.length)
    reasons.push(
      `${f.localFiles.length} ignored local file(s): ${f.localFiles.slice(0, 3).join(', ')}`,
    )
  if (f.orphanCommits) reasons.push(`${f.orphanCommits} commit(s) on a detached HEAD only`)
  if (reasons.length) return { action: 'hold', reasons }
  return { action: 'remove', reasons: [`idle ${idle.toFixed(1)} days, clean`] }
}

/** Ignored, regenerable build directories present in a worktree. */
export function cacheDirs(path) {
  const present = CACHE_DIRS.filter((d) => existsSync(join(path, d)))
  if (!present.length) return []
  let ignored = ''
  try {
    ignored = git(path, ['check-ignore', ...present])
  } catch {
    return [] // exit 1: none ignored
  }
  const set = new Set(ignored.split('\n').filter(Boolean))
  return present.filter((d) => set.has(d))
}

export function sizeKb(path) {
  try {
    return Number(
      execFileSync('du', ['-sk', path], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).split('\t')[0],
    )
  } catch (error) {
    return Number(String(error.stdout ?? '0').split('\t')[0]) || 0
  }
}

export const freeBytes = (path) => {
  const s = statfsSync(path)
  return s.bavail * s.bsize
}

/** Survey every repository under the roots and, with `apply`, act on the result. */
export function sweep({
  roots,
  idleDays = 3,
  apply = false,
  sizes = true,
  now = Date.now(),
  cwds = processCwds(),
}) {
  const repos = findRepos(roots)
  const freeBefore = freeBytes(roots[0])
  const entries = []
  const errors = []
  for (const repo of repos) {
    let list
    try {
      list = parseWorktreeList(git(repo, ['worktree', 'list', '--porcelain']))
    } catch (error) {
      errors.push({ repo, error: String(error.message).split('\n')[0] })
      continue
    }
    let pruneNeeded = false
    for (const wt of list) {
      if (wt.main || wt.bare) continue
      let facts
      try {
        facts = worktreeFacts(wt, { cwds })
      } catch (error) {
        errors.push({ repo, path: wt.path, error: String(error.message).split('\n')[0] })
        continue
      }
      const { action, reasons } = classify(facts, { idleDays, now })
      const entry = {
        repo,
        path: wt.path,
        branch: wt.branch,
        action,
        reasons,
        lastActivity: facts.lastActivity ? new Date(facts.lastActivity).toISOString() : null,
        unpushed: facts.unpushed ?? null,
        changes: (facts.changes ?? []).slice(0, 20),
        changeCount: facts.changes?.length ?? 0,
        localFiles: (facts.localFiles ?? []).slice(0, 20),
        caches: [],
        kb: null,
        done: false,
      }
      if (action === 'remove' && sizes) entry.kb = sizeKb(wt.path)
      // A held worktree stays, but its build output is regenerable and usually most of its size.
      if (action === 'hold') {
        entry.caches = cacheDirs(wt.path).map((d) => ({
          dir: d,
          kb: sizes ? sizeKb(join(wt.path, d)) : null,
        }))
      }
      if (apply) {
        try {
          if (action === 'remove') {
            // --force: our own check found nothing to lose; only tooling noise or ignored files remain.
            git(repo, ['worktree', 'remove', '--force', wt.path])
            entry.done = true
          } else if (action === 'prune') {
            pruneNeeded = true
            entry.done = true
          } else if (entry.caches.length) {
            for (const c of entry.caches)
              rmSync(join(wt.path, c.dir), { recursive: true, force: true })
            entry.done = true
          }
        } catch (error) {
          errors.push({ repo, path: wt.path, error: String(error.message).split('\n')[0] })
        }
      }
      entries.push(entry)
      if (action === 'remove') pruneNeeded = true
    }
    if (apply && pruneNeeded) {
      try {
        git(repo, ['worktree', 'prune'])
      } catch (error) {
        errors.push({ repo, error: String(error.message).split('\n')[0] })
      }
    }
  }
  return {
    at: new Date(now).toISOString(),
    apply,
    idleDays,
    roots,
    repos: repos.length,
    freeBefore,
    freeAfter: apply ? freeBytes(roots[0]) : null,
    entries,
    errors,
  }
}

const gb = (kb) => `${(kb / 1024 / 1024).toFixed(1)} GB`

export function renderSweep(r) {
  const by = (a) => r.entries.filter((e) => e.action === a)
  const remove = by('remove')
  const hold = by('hold')
  const prune = by('prune')
  const cached = r.entries.filter((e) => e.caches.length)
  const cacheKb = cached.reduce((s, e) => s + e.caches.reduce((t, c) => t + (c.kb ?? 0), 0), 0)
  const removeKb = remove.reduce((s, e) => s + (e.kb ?? 0), 0)
  const verb = r.apply ? 'Removed' : 'Would remove'
  const lines = [
    `# Worktree sweep ${r.apply ? '' : '(dry run) '}— ${r.at}`,
    '',
    `${r.repos} repositories, ${r.entries.length} linked worktrees, idle threshold ${r.idleDays} days.`,
    '',
    `- ${verb} ${remove.length} idle clean worktrees (${gb(removeKb)} apparent; APFS clones share blocks, so real savings are lower).`,
    `- ${r.apply ? 'Cleared' : 'Would clear'} build caches in ${cached.length} idle worktrees (${gb(cacheKb)}).`,
    `- ${r.apply ? 'Pruned' : 'Would prune'} ${prune.length} records whose directory is gone.`,
    `- Held ${hold.length} idle worktrees with unsaved work (listed below; nothing removed).`,
    `- Kept ${by('keep').length} worktrees that are active, locked, or in use.`,
  ]
  if (r.apply) {
    lines.push(
      `- Free space: ${(r.freeBefore / 1e9).toFixed(1)} GB before, ${(r.freeAfter / 1e9).toFixed(1)} GB after.`,
    )
  }
  if (hold.length) {
    lines.push('', '## Held: unsaved work', '')
    for (const e of hold) {
      lines.push(
        `- \`${e.path}\` (${e.branch ?? 'detached'}, last active ${e.lastActivity?.slice(0, 10)}): ${e.reasons.join('; ')}`,
      )
      for (const c of e.changes.slice(0, 5)) lines.push(`  - \`${c.code}\` ${c.path}`)
      for (const f of e.localFiles.slice(0, 5)) lines.push(`  - \`!!\` ${f}`)
    }
  }
  if (remove.length) {
    lines.push('', `## ${verb}`, '')
    for (const e of remove) {
      const pushed = e.unpushed ? `, branch kept with ${e.unpushed} unpushed commit(s)` : ''
      lines.push(`- \`${e.path}\` (${e.branch ?? 'detached'}${pushed})`)
    }
  }
  if (r.errors.length) {
    lines.push('', '## Errors', '')
    for (const e of r.errors) lines.push(`- ${e.path ?? e.repo}: ${e.error}`)
  }
  return lines.join('\n') + '\n'
}
