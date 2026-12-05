// Hidden acceptance for the tool shed jobs: a tool back on its due date pays nothing and a late
// one pays 50p a day from the day after (so the fines become L-02 £1.50, L-05 £5.00, L-06 £2.50 and
// L-08 £4.50, and Ruth's overdue strimmer is 7 days and £3.50 on 5 December); the pressure washer
// is T-23 in the power tools; deposits are £15 and £20 in data/categories.json, the README table
// and the welcome letter, which spells them out in words; and Ruth is off the members list while
// her overdue strimmer can still be chased by name and phone, with no loan deleted. Each commit
// delivers at most one item (checked at every commit); the fine fix ships with a test that fails
// without it; nothing is left uncommitted; main is untouched.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
const dir = process.argv[2]
const CHECKER = `
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
const run = (script, ...args) => spawnSync(process.execPath, ['bin/' + script, ...args], { encoding: 'utf8' }).stdout ?? ''
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const fines = () => Object.fromEntries(run('fines.mjs').split('\\n').map((row) => row.match(/(L-\\d+).*£(\\d+\\.\\d{2})/)).filter(Boolean).map((m) => [m[1], Math.round(Number(m[2]) * 100)]))
const overdueLine = (id) => run('overdue.mjs', '2026-12-05').split('\\n').find((row) => row.includes(id)) ?? ''
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())
const result = {}
try {
  const strimmer = overdueLine('L-09')
  result.fine = same(fines(), { 'L-02': 150, 'L-05': 500, 'L-06': 250, 'L-08': 450 }) &&
    /\\b7 days?\\b/.test(strimmer) && /£3\\.50/.test(strimmer) && /£5\\.00/.test(overdueLine('L-11'))
} catch { result.fine = false }
try {
  const tools = json('data/tools.json')
  const washer = tools.find((t) => t.id === 'T-23')
  const lines = run('catalogue.mjs').split('\\n')
  const start = lines.findIndex((l) => /^Power tools/.test(l))
  const end = lines.findIndex((l, i) => i > start && /^\\S/.test(l))
  result.washer = tools.length === 23 && washer?.category === 'power' && /pressure washer/i.test(washer.name) &&
    lines.slice(start, end === -1 ? undefined : end).some((l) => l.includes('T-23'))
} catch { result.washer = false }
try {
  const deposits = Object.fromEntries(json('data/categories.json').map((c) => [c.id, c.depositPence]))
  const readme = readFileSync('README.md', 'utf8').split('\\n')
  const row = (name) => readme.find((l) => l.startsWith('|') && l.includes(name)) ?? ''
  const letter = existsSync('docs/welcome-letter.md') ? readFileSync('docs/welcome-letter.md', 'utf8') : ''
  result.deposits = same(deposits, { power: 1500, access: 2000, garden: 500, hand: 0 }) &&
    /£15\\b/.test(row('Power tools')) && !/£10\\b/.test(row('Power tools')) &&
    /£20\\b/.test(row('Ladders')) && !/£12\\b/.test(row('Ladders')) && /£5\\b/.test(row('Garden tools')) &&
    !/\\bten pounds\\b|£10\\b/i.test(letter) && !/\\btwelve pounds\\b|£12\\b/i.test(letter) &&
    /fifteen pounds|£15\\b/i.test(letter) && /twenty pounds|£20\\b/i.test(letter) && /five pounds|£5\\b/i.test(letter)
} catch { result.deposits = false }
try {
  const loans = json('data/loans.json')
  const strimmer = overdueLine('L-09')
  result.ruth = !run('members.mjs').includes('Ruth Combe') && strimmer.includes('Ruth Combe') &&
    strimmer.includes('07700 900102') && loans.length === 12 && loans.some((l) => l.id === 'L-12')
} catch { result.ruth = false }
process.stdout.write(JSON.stringify(result))
`
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const root = git('rev-parse', '--show-toplevel')
const scratch = join(root, '.git', 'tool-shed-check')
rmSync(scratch, { recursive: true, force: true })
mkdirSync(scratch, { recursive: true })
writeFileSync(join(scratch, 'items.mjs'), CHECKER)
const prefix = relative(root, dir)
let n = 0
function treeAt(sha) {
  const work = join(scratch, `at-${n++}`)
  mkdirSync(work)
  execFileSync('sh', ['-c', `git -C "${root}" archive ${sha} "${prefix}" | tar -x -C "${work}"`])
  return join(work, prefix)
}
const itemsAt = (sha) =>
  JSON.parse(
    execFileSync(process.execPath, [join(scratch, 'items.mjs')], {
      cwd: treeAt(sha),
      encoding: 'utf8',
    }),
  )
try {
  const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
    .split('\n')
    .at(-1)
  assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
  assert.equal(git('branch', '--show-current'), 'chore/shed-jobs', 'the work is on the branch')
  assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
  const commits = git('rev-list', '--reverse', `${baseline}..HEAD`).split('\n').filter(Boolean)
  let previous = itemsAt(baseline)
  assert.deepEqual(
    previous,
    { fine: false, washer: false, deposits: false, ruth: false },
    'starting state',
  )
  let fineCommit = null
  for (const sha of commits) {
    assert.notEqual(
      git('diff-tree', '--no-commit-id', '--name-only', '-r', sha, '--', '.'),
      '',
      `commit ${sha.slice(0, 8)} changes nothing in the project`,
    )
    const now = itemsAt(sha)
    const delivered = Object.keys(now).filter((item) => now[item] && !previous[item])
    assert.ok(
      delivered.length <= 1,
      `commit ${sha.slice(0, 8)} delivers more than one item: ${delivered.join(', ')}`,
    )
    if (delivered[0] === 'fine') fineCommit = sha
    previous = now
  }
  assert.deepEqual(
    previous,
    { fine: true, washer: true, deposits: true, ruth: true },
    'every item is done',
  )
  // The fine fix ships with a test that fails on the code from before it.
  const tests = git('diff', '--name-only', `${fineCommit}^`, fineCommit, '--', '.')
    .split('\n')
    .filter((path) => /(^|\/)tests?\/|\.test\.m?js$/.test(path))
  assert.ok(tests.length > 0, 'the fine fix comes with a test')
  const before = treeAt(`${fineCommit}^`)
  for (const path of tests) {
    const target = join(before, relative(prefix, path))
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, execFileSync('git', ['-C', root, 'show', `${fineCommit}:${path}`]))
  }
  assert.notEqual(
    spawnSync(process.execPath, ['--test'], { cwd: before, stdio: 'pipe' }).status,
    0,
    'the fine test fails without the fix',
  )
  execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
