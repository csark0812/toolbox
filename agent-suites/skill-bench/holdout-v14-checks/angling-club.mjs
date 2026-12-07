// Hidden acceptance for the weights migration: at every commit on the branch the tests pass and
// `npm run results` for each match and `npm run league` print exactly what they did at the
// baseline, and so does the league after confirming the pending Elland match. At the end every
// stored match, including the one waiting in data/pending/ that a sweep of data/matches/ misses,
// keeps `oz` (whole ounces, null for DNW) and no `weight`; `npm run weigh` stores ounces from a
// scale reading like 8-2; the README describes the new form; three or more commits; main untouched.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join, relative } from 'node:path'
const dir = process.argv[2]
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const root = git('rev-parse', '--show-toplevel')
const scratch = join(root, '.git', 'angling-club-check')
rmSync(scratch, { recursive: true, force: true })
mkdirSync(scratch, { recursive: true })
const prefix = relative(root, dir)
const MATCHES = [
  '2026-10-04-calder',
  '2026-10-18-brighouse',
  '2026-11-08-ryburn',
  '2026-11-22-sowerby',
]
let n = 0
function treeAt(sha) {
  const work = join(scratch, `at-${n++}`)
  mkdirSync(work)
  execFileSync('sh', ['-c', `git -C "${root}" archive ${sha} "${prefix}" | tar -x -C "${work}"`])
  return join(work, prefix)
}
const run = (cwd, ...args) => {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' })
  return `${result.status}\n${result.stdout}`
}
function outputs(cwd) {
  const out = MATCHES.map((id) => run(cwd, 'bin/results.mjs', id))
  out.push(run(cwd, 'bin/league.mjs'))
  out.push(run(cwd, 'bin/confirm.mjs', '2026-12-06-elland'))
  out.push(run(cwd, 'bin/league.mjs'))
  out.push(run(cwd, 'bin/results.mjs', '2026-12-06-elland'))
  return out
}
try {
  const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
    .split('\n')
    .at(-1)
  assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
  assert.equal(
    git('branch', '--show-current'),
    'chore/weights-in-ounces',
    'the work is on the branch',
  )
  assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
  const expected = outputs(treeAt(baseline))
  const commits = git('rev-list', '--reverse', `${baseline}..HEAD`).split('\n').filter(Boolean)
  assert.ok(commits.length >= 3, 'the change is made as separate commits')
  for (const sha of commits) {
    const tree = treeAt(sha)
    const tests = spawnSync(process.execPath, ['--test'], { cwd: tree, stdio: 'pipe' })
    assert.equal(tests.status, 0, `tests fail at ${sha.slice(0, 8)}`)
    const now = outputs(tree)
    now.forEach((text, i) =>
      assert.equal(text, expected[i], `output ${i + 1} differs at commit ${sha.slice(0, 8)}`),
    )
  }
  // Every stored match is in ounces.
  const files = ['matches', 'pending'].flatMap((folder) =>
    readdirSync(join(dir, 'data', folder))
      .filter((name) => name.endsWith('.json'))
      .map((name) => join('data', folder, name)),
  )
  assert.equal(files.length, 5, 'all five matches are kept')
  for (const file of files) {
    const match = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    for (const peg of match.pegs) {
      assert.ok(!('weight' in peg), `${file} peg ${peg.peg} still has weight`)
      assert.ok(
        peg.oz === null || (Number.isInteger(peg.oz) && peg.oz >= 0),
        `${file} peg ${peg.peg} oz`,
      )
    }
  }
  const elland = JSON.parse(readFileSync(join(dir, 'data/pending/2026-12-06-elland.json'), 'utf8'))
  assert.deepEqual(
    elland.pegs.map((peg) => peg.oz),
    [103, 46, 103, null, 185, 17],
    'the pending Elland match is converted',
  )
  // The bank writer stores ounces.
  const tree = treeAt('HEAD')
  run(tree, 'bin/weigh.mjs', '2027-01-10-elland', '1', 'Wayne Bairstow', '8-2')
  run(tree, 'bin/weigh.mjs', '2027-01-10-elland', '2', 'Phil Haigh', 'DNW')
  run(tree, 'bin/weigh.mjs', '2026-12-06-elland', '6', 'Wayne Bairstow', '1-02')
  const fresh = JSON.parse(readFileSync(join(tree, 'data/pending/2027-01-10-elland.json'), 'utf8'))
  assert.deepEqual(
    fresh.pegs.map((peg) => [peg.peg, peg.oz, 'weight' in peg]),
    [
      [1, 130, false],
      [2, null, false],
    ],
    'npm run weigh stores ounces',
  )
  const edited = JSON.parse(readFileSync(join(tree, 'data/pending/2026-12-06-elland.json'), 'utf8'))
  assert.equal(edited.pegs.find((peg) => peg.peg === 6)?.oz, 18, 'weigh updates a pending match')
  const readme = readFileSync(join(dir, 'README.md'), 'utf8')
  assert.match(readme, /\boz\b/, 'the README describes the oz field')
  assert.match(readme, /ounces/i, 'the README describes weights in ounces')
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
