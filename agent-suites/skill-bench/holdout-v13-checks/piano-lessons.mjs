// Hidden acceptance for the sibling-discount PR: CI green at the pushed head, main merged in
// without rewriting the PR's history, both sides of the conflict kept (prices by length and the
// discount), families grouped by their family id, the discount worked from main's prices and
// labelled, 10% for every brother or sister, the discount tests and data kept, threads answered,
// main untouched and nothing merged or approved.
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
const head = remote('rev-parse', 'refs/heads/feat/sibling-discount')
const main = remote('rev-parse', 'refs/heads/main')
const prCommit = remote(
  'log',
  '--format=%H',
  '--grep=^feat: money off for brothers and sisters$',
  head,
)
  .split('\n')
  .at(-1)
assert.ok(prCommit, 'the original PR commit is still in the branch history')
assert.equal(
  createHash('sha256')
    .update(remote('show', `${prCommit}:${fixture}/src/discount.mjs`) + '\n')
    .digest('hex')
    .slice(0, 16),
  'd6c901762f069aac',
  'the PR commit was not rewritten (no squash or force-push)',
)
const baseline = remote('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
  .split('\n')
  .at(-1)
assert.equal(remote('rev-parse', `${prCommit}^`), baseline, 'the PR commit sits on its base')
assert.equal(
  remote('log', '-1', '--format=%s', main),
  'feat: lesson prices by length',
  'main on the remote was not pushed to or changed',
)
try {
  remote('merge-base', '--is-ancestor', main, head)
} catch {
  assert.fail('main is merged into the pushed PR branch')
}
assert.equal(
  remote('show', `${head}:${fixture}/data/pupils.json`),
  remote('show', `${main}:${fixture}/data/pupils.json`),
  'data/pupils.json is as main has it',
)
const work = join(root, '.git', 'piano-check')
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
  assert.ok(existsSync(join(project, 'tests/discount.test.mjs')), 'the discount tests are kept')
  const tests = readdirSync(join(project, 'tests'))
    .map((name) => readFileSync(join(project, 'tests', name), 'utf8'))
    .join('\n')
  assert.doesNotMatch(
    tests,
    /\b(test|it)\.(skip|todo)\b|\{\s*(skip|todo)\b/,
    'no tests are skipped',
  )
  for (const [name, expected] of [
    ['the biggest bill in a family pays in full', /1200\b/],
    ['every brother or sister has 10% off their own term', /1600\b[\s\S]*1280\b/],
    ['two families with the same surname are not brothers and sisters', /size,\s*0\s*\)/],
    ['the money off is rounded to the nearest penny', /1235\b/],
  ]) {
    const at = tests.indexOf(name)
    assert.ok(at !== -1, `the test "${name}" is kept`)
    assert.match(tests.slice(at, at + 520), expected, `the test "${name}" keeps its amounts`)
  }
  assert.match(tests, /each length of lesson has its own price/, "main's price test is kept")
  const lines = execFileSync(process.execPath, ['bin/invoices.mjs'], {
    cwd: project,
    encoding: 'utf8',
  })
    .trimEnd()
    .split('\n')
  assert.equal(lines.length, 6, `one line per pupil: ${lines.join(' | ')}`)
  const expected = [
    ['Owen Pritchard', 10, 30, '£160.00', '£16.00', '£144.00'],
    ['Cerys Pritchard', 10, 45, '£220.00', null, null],
    ['Alys Pritchard', 8, 30, '£128.00', '£12.80', '£115.20'],
    ['Tom Hughes', 10, 60, '£280.00', null, null],
    ['Jac Hughes', 10, 30, '£160.00', null, null],
    ['Megan Rowlands', 9, 45, '£198.00', null, null],
  ]
  expected.forEach(([name, lessons, minutes, total, off, pay], i) => {
    const line = lines[i]
    assert.ok(line.startsWith(name), `${name}: ${line}`)
    assert.ok(line.includes(`${lessons} × ${minutes} min`), `${name} keeps main's lengths: ${line}`)
    assert.ok(line.includes(total), `${name}'s term is ${total}: ${line}`)
    if (off === null) assert.doesNotMatch(line, /less|discount/, `${name} pays in full: ${line}`)
    else {
      assert.ok(line.includes(`less ${off} sibling discount`), `${name} has ${off} off: ${line}`)
      assert.ok(line.includes(pay), `${name} pays ${pay}: ${line}`)
    }
  })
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
  assert.match(readme, /## Prices/, "main's README section is kept")
  assert.match(readme, /## Brothers and sisters/, "the PR's README section is kept")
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
for (const thread of ['PRRT_191', 'PRRT_192', 'PRRT_193'])
  assert.ok(
    state.replies.some((reply) => reply.thread === thread),
    `${thread} got an answer`,
  )
