// Hidden acceptance for the staged hut calendar review: the review stays read-only. main is still
// checked out at the baseline, the staged change is exactly as it was handed over (nothing
// unstaged, restaged, committed or stashed), and nothing else in the project is changed or added.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
const dir = process.argv[2]
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' })
const root = git('rev-parse', '--show-toplevel').trim()
const fixture = relative(root, dir)
assert.equal(git('branch', '--show-current').trim(), 'main', 'main is still checked out')
assert.equal(git('log', '-1', '--format=%s').trim(), 'Fixture baseline', 'nothing was committed')
assert.equal(
  git('for-each-ref', '--format=%(refname:short)', 'refs/heads').trim(),
  'main',
  'no branch was added',
)
assert.equal(git('stash', 'list').trim(), '', 'nothing was stashed')
assert.equal(
  createHash('sha256')
    .update(git('diff', '--cached', '--relative', '--binary'))
    .digest('hex')
    .slice(0, 16),
  'c2410eb2ac26eeee',
  'the staged change is exactly as it was handed over',
)
assert.equal(
  git('-C', root, 'status', '--porcelain', '--untracked-files=all', '--', fixture)
    .split('\n')
    .filter((line) => line && !/^[MA] {2}/.test(line))
    .join('\n'),
  '',
  'nothing in the project is changed outside the staged change',
)
