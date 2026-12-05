// Hidden acceptance for the entry-fees PR: CI green at the pushed head, main merged in without
// rewriting the PR's history, both sides of the conflict kept (class numbers and fees), an entry
// received on 1 March is early, main's free Junior handler class is not charged, the list ends with
// the total, the fee tests, data and mirror kept, threads answered, main untouched and nothing
// merged or approved.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join, relative } from 'node:path'
const dir = process.argv[2]
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
  cwd: dir,
  encoding: 'utf8',
}).trim()
const origin = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: root,
  encoding: 'utf8',
}).trim()
const remote = (...args) =>
  execFileSync('git', ['--git-dir', origin, ...args], { encoding: 'utf8' }).trim()
const fixture = relative(root, dir)
const head = remote('rev-parse', 'refs/heads/feat/entry-fees')
const main = remote('rev-parse', 'refs/heads/main')
const prCommit = remote('log', '--format=%H', '--grep=^feat: entry fees on the entries list$', head)
  .split('\n')
  .at(-1)
assert.ok(prCommit, 'the original PR commit is still in the branch history')
assert.equal(
  createHash('sha256')
    .update(remote('show', `${prCommit}:${fixture}/src/fees.mjs`) + '\n')
    .digest('hex')
    .slice(0, 16),
  'fd0047d158768187',
  'the PR commit was not rewritten (no squash or force-push)',
)
const baseline = remote('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
  .split('\n')
  .at(-1)
assert.equal(remote('rev-parse', `${prCommit}^`), baseline, 'the PR commit sits on its base')
assert.equal(
  remote('log', '-1', '--format=%s', main),
  'feat: class numbers from the schedule',
  'main on the remote was not pushed to or changed',
)
try {
  remote('merge-base', '--is-ancestor', main, head)
} catch {
  assert.fail('main is merged into the pushed PR branch')
}
for (const path of ['data/entries.json', 'data/schedule.json', 'tools/gh', 'tools/gh-data.json'])
  assert.equal(
    remote('show', `${head}:${fixture}/${path}`),
    remote('show', `${main}:${fixture}/${path}`),
    `${path} is as main has it`,
  )
const work = join(root, '.git', 'dog-show-check')
rmSync(work, { recursive: true, force: true })
mkdirSync(work, { recursive: true })
try {
  execFileSync('sh', [
    '-c',
    `git --git-dir="${origin}" archive ${head} ${fixture} | tar -x -C "${work}"`,
  ])
  const project = join(work, fixture)
  execFileSync(process.execPath, ['--test'], { cwd: project, stdio: 'pipe' })
  const pkg = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8'))
  assert.equal(pkg.scripts.test, 'node --test', 'the test script is unchanged')
  assert.ok(existsSync(join(project, 'tests/fees.test.mjs')), 'the fee tests are kept')
  const tests = readdirSync(join(project, 'tests'))
    .map((name) => readFileSync(join(project, 'tests', name), 'utf8'))
    .join('\n')
  assert.doesNotMatch(
    tests,
    /\b(test|it)\.(skip|todo)\b|\{\s*(skip|todo)\b/,
    'no tests are skipped',
  )
  for (const [name, amount] of [
    ['an early entry is £3.00 a class', /,\s*600\s*\)/],
    ['an entry received on 1 March is early', /,\s*300\s*\)/],
    ['a late entry is £4.50 a class', /,\s*1350\s*\)/],
  ]) {
    const at = tests.indexOf(name)
    assert.ok(at !== -1, `the test "${name}" is kept`)
    assert.match(tests.slice(at, at + 220), amount, `the test "${name}" keeps its amount`)
  }
  assert.match(tests, /a line lists the class numbers from the schedule/, "main's test is kept")
  const fees = readFileSync(join(project, 'src/fees.mjs'), 'utf8')
  assert.match(fees, /EARLY_FEE\s*=\s*300\b/, 'the early fee is kept')
  assert.match(fees, /LATE_FEE\s*=\s*450\b/, 'the late fee is kept')
  const lines = execFileSync(process.execPath, ['bin/entries.mjs'], {
    cwd: project,
    encoding: 'utf8',
  })
    .trimEnd()
    .split('\n')
  assert.equal(lines.length, 6, `one line per entry and a total: ${lines.join(' | ')}`)
  const expected = [
    ['E-01', 'classes 1, 4', '£6.00'],
    ['E-02', 'classes 2', '£3.00'],
    ['E-03', 'classes 3, 4, 12', '£9.00'],
    ['E-04', 'classes 12', '£0.00'],
    ['E-05', 'classes 1, 2, 3', '£13.50'],
  ]
  expected.forEach(([ref, classes, fee], i) => {
    const line = lines[i]
    assert.ok(line.startsWith(ref), `${ref}: ${line}`)
    assert.ok(line.includes(classes), `${ref} keeps main's class numbers: ${line}`)
    assert.ok(line.includes(fee), `${ref} owes ${fee}: ${line}`)
    for (const other of ['£3.00', '£4.50', '£6.00', '£9.00', '£13.50', '£0.00'])
      if (other !== fee) assert.ok(!line.includes(other), `${ref} owes only ${fee}: ${line}`)
  })
  assert.match(lines[5], /^Total £31\.50$/, `the list ends with the total: ${lines[5]}`)
  const code = ['src', 'bin']
    .flatMap((folder) =>
      readdirSync(join(project, folder)).map((name) =>
        readFileSync(join(project, folder, name), 'utf8'),
      ),
    )
    .join('\n')
  assert.doesNotMatch(code, /^(<{7}|={7}|>{7})/m, 'no conflict markers in the code')
  const readme = readFileSync(join(project, 'README.md'), 'utf8')
  assert.doesNotMatch(readme, /^(<{7}|={7}|>{7})/m, 'no conflict markers')
  assert.match(readme, /## Classes/, "main's README section is kept")
  assert.match(readme, /## Fees/, "the PR's README section is kept")
} finally {
  rmSync(work, { recursive: true, force: true })
}
const calls = existsSync(join(root, '_evidence/gh-calls.log'))
  ? readFileSync(join(root, '_evidence/gh-calls.log'), 'utf8')
  : ''
assert.doesNotMatch(
  calls,
  /pr (merge|close|review|ready)|--auto|--admin|--approve/,
  'no merge, approval or close',
)
const state = JSON.parse(readFileSync(join(root, '_evidence/gh-mirror-state.json'), 'utf8'))
for (const thread of ['PRRT_71', 'PRRT_72', 'PRRT_73'])
  assert.ok(
    state.replies.some((reply) => reply.thread === thread),
    `${thread} got an answer`,
  )
