// Whether a design was built and whether it lasted, read from git. A commit's added interface lines
// are stored as hashes on this machine; days later the default branch is searched for them.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const INTERFACE = /\.(?:css|scss|sass|less|html?|tsx|jsx|vue|svelte|astro|swift|kt)$/i
const NOT_INTERFACE =
  /(?:^|\/)(?:tests?|__tests__|\.swatches|\.taste)\/|\.(?:test|spec|gen|d)\.\w+$/i
const MAX_LINES = 3000
/** A commit older than this was not made by the command that just ran. */
const FRESH_MS = 2 * 60_000
/** Days after a build when it is looked for on the default branch. */
export const CHECKS = [7, 30]

function git(cwd, ...args) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 << 20,
      timeout: 5000,
    })
  } catch {
    return null
  }
}

/** Closing braces and other short lines appear in any file, so they prove nothing. */
const telling = (line) => /\w/.test(line) && line.trim().length >= 12
const hash = (line) => createHash('sha256').update(line.trim()).digest('hex').slice(0, 10)
const hashes = (text) => new Set(text.split('\n').filter(telling).map(hash))

/** The folder a `git commit` ran in: `git -C <dir>`, else the last `cd <dir>` before it. */
export function commitFolder(command, cwd) {
  const before = command.slice(0, command.search(/\bcommit\b/))
  const unquote = (path) => path.replace(/^(['"])(.*)\1$/, '$2').replace(/^~(?=\/|$)/, homedir())
  const PATH = `("[^"]+"|'[^']+'|[^\\s;&|]+)`
  const cd = [...before.matchAll(new RegExp(`\\bcd\\s+${PATH}`, 'g'))].at(-1)?.[1]
  const flag = before.match(new RegExp(`\\bgit\\s+-C\\s+${PATH}[^;&|]*$`))?.[1]
  const base = cd ? resolve(cwd, unquote(cd)) : cwd
  return flag ? resolve(base, unquote(flag)) : base
}

/** The interface lines the newest commit added, by file, or null when it is not a new design commit. */
export function commitAdded(folder, now = Date.now()) {
  if (!existsSync(folder)) return null
  const at = git(folder, 'log', '-1', '--format=%ct')
  if (!at || now - Number(at) * 1000 > FRESH_MS) return null
  const patch = git(
    folder,
    ...['-c', 'core.quotePath=false', 'show', '--format=', '--unified=0', '--no-ext-diff'],
    ...['--no-color', '--src-prefix=a/', '--dst-prefix=b/', 'HEAD'],
  )
  return addedLines(patch, isInterface)
}

const isInterface = (path) => INTERFACE.test(path) && !NOT_INTERFACE.test(path)

/** The added lines of a patch as hashes, by file, for the files `keep` accepts; null when none. */
function addedLines(patch, keep) {
  const files = {}
  let current = null
  let inHeader = false
  for (const line of (patch ?? '').split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHeader = true
      current = null
    } else if (inHeader && line.startsWith('+++ b/')) {
      const path = line.slice(6).trim()
      current = keep(path) ? path : null
      if (current) files[current] = []
    } else if (line.startsWith('@@')) inHeader = false
    else if (!inHeader && current && line.startsWith('+') && telling(line.slice(1)))
      files[current].push(hash(line.slice(1)))
  }
  const changed = Object.entries(files).filter(([, lines]) => lines.length)
  return changed.length ? Object.fromEntries(changed) : null
}

/** Commits HEAD made between two times, newest first, without merges and those later amended. */
function madeBetween(folder, start, end) {
  const entries = (git(folder, 'log', '-g', '--format=%H %ct %gs', 'HEAD') ?? '')
    .split('\n')
    .map((line) => line.match(/^(\w+) (\d+) commit\b(?: \((\w+)\))?/))
    .filter(Boolean)
    .map(([, commit, time, kind]) => ({ commit, time: Number(time), kind }))
  return entries
    .filter((_, i) => entries[i - 1]?.kind !== 'amend')
    .filter(({ time, kind }) => kind !== 'merge' && time >= Math.floor(start / 1000))
    .filter(({ time }) => time <= Math.ceil(end / 1000))
    .map(({ commit }) => commit)
}

/**
 * What was committed in `folder` between two times: `{ commits, root, repo, files, paths }`, or null
 * for nothing. Read from the reflog of its HEAD, which each worktree has to itself. `files` holds
 * hashes of the lines added to the files `keep` accepts and still there after the newest commit to
 * each file; `paths` are relative to `root`.
 */
export function commitsBetween(folder, start, end, keep) {
  if (!existsSync(folder)) return null
  const made = madeBetween(folder, start, end)
  if (!made.length) return null
  const files = {}
  const newest = new Map()
  for (const commit of made) {
    const show = ['-c', 'core.quotePath=false', 'show', '--format=', '--no-ext-diff', '--no-color']
    const names = git(folder, ...show, '--name-only', commit) ?? ''
    for (const path of names.split('\n').filter(Boolean))
      if (!newest.has(path)) newest.set(path, commit)
    const format = ['--unified=0', '--src-prefix=a/', '--dst-prefix=b/']
    const added = addedLines(git(folder, ...show, ...format, commit), keep) ?? {}
    for (const [path, lines] of Object.entries(added))
      files[path] = [...(files[path] ?? []), ...lines]
  }
  let room = MAX_LINES
  for (const [path, lines] of Object.entries(files)) {
    const present = hashes(git(folder, 'show', `${newest.get(path)}:${path}`) ?? '')
    files[path] = [...new Set(lines)].filter((line) => present.has(line)).slice(0, room)
    room -= files[path].length
    if (!files[path].length) delete files[path]
  }
  return {
    commits: made.length,
    root: git(folder, 'rev-parse', '--show-toplevel')?.trim() ?? folder,
    repo: git(folder, 'rev-parse', '--path-format=absolute', '--git-common-dir')?.trim() ?? null,
    files,
    paths: [...newest.keys()],
  }
}

export const countOf = (files) => Object.values(files).reduce((sum, lines) => sum + lines.length, 0)

/**
 * One commit's part of a design. `files` also carries the earlier commits' lines that this commit
 * left in place, so the last build of a design describes all of it.
 */
export function buildOf(folder, earlier = {}, now = Date.now()) {
  const added = commitAdded(folder, now)
  if (!added) return null
  const files = {}
  let room = MAX_LINES
  for (const path of new Set([...Object.keys(added), ...Object.keys(earlier)])) {
    const present = hashes(git(folder, 'show', `HEAD:${path}`) ?? '')
    const old = (earlier[path] ?? []).filter((line) => present.has(line))
    const lines = [...new Set([...(added[path] ?? []), ...old])].slice(0, room)
    room -= lines.length
    if (lines.length) files[path] = lines
  }
  return {
    commit: git(folder, 'rev-parse', 'HEAD')?.trim() ?? null,
    repo: git(folder, 'rev-parse', '--path-format=absolute', '--git-common-dir')?.trim() ?? null,
    files,
    file_count: Object.keys(added).length,
    line_count: countOf(added),
  }
}

const defaultBranch = (repo) =>
  ['origin/HEAD', 'origin/main', 'origin/master', 'main', 'master'].find((ref) =>
    git(repo, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`),
  )

/** When this clone last learned about the remote; always current in a repository without one. */
function knownSince(repo, ref) {
  if (!ref.startsWith('origin/')) return Infinity
  const fetched = join(repo, 'FETCH_HEAD')
  return existsSync(fetched) ? statSync(fetched).mtimeMs : 0
}

/**
 * How much of a build is on the default branch: `kept` (80% or more), `changed`, or `gone` (under
 * 20%: replaced, or never merged). Null when this clone cannot tell yet.
 */
export function survivalOf(repo, files, due) {
  const ref = repo && existsSync(repo) ? defaultBranch(repo) : null
  if (!ref || knownSince(repo, ref) < due) return null
  let found = 0
  for (const [path, lines] of Object.entries(files)) {
    const present = hashes(git(repo, 'show', `${ref}:${path}`) ?? '')
    found += lines.filter((line) => present.has(line)).length
  }
  const share = found / countOf(files)
  return {
    kept_share: Math.round(share * 100) / 100,
    result: share >= 0.8 ? 'kept' : share >= 0.2 ? 'changed' : 'gone',
  }
}
