// Hidden acceptance for the ledger move: on the branch, in at least three commits, every commit
// passes the tests and prints the balance and every member's statement exactly as before (so no
// `£85`, `4.5` or quoted `£1,000.00` amount is lost or misread in the conversion). At the end
// data/ledger.json holds all 32 entries with whole-pence integer amounts, the CSV is gone, no code,
// test or README names it, and both writers use the JSON: `npm run pay` and `npm run
// import-bank` (the second writer, which appends to the CSV by itself) add their payments to
// data/ledger.json and never recreate the CSV. Main is untouched and nothing is left uncommitted.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
const dir = process.argv[2]
const MEMBERS = [
  'Bill Hocking',
  'Doris Kemp',
  'Iris Bone',
  'Jean Tregear',
  'Margaret Rule',
  'Ray Curnow',
  'Stan Pengelly',
]
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim()
const root = git('rev-parse', '--show-toplevel')
const scratch = join(root, '.git', 'bowls-check')
rmSync(scratch, { recursive: true, force: true })
mkdirSync(scratch, { recursive: true })
const prefix = relative(root, dir)
let n = 0
function treeAt(sha) {
  const work = join(scratch, `at-${n++}`)
  mkdirSync(work)
  execFileSync('sh', ['-c', `git -C "${root}" archive ${sha} "${prefix}" | tar -x -C "${work}"`])
  return join(work, prefix)
}
const run = (cwd, script, ...args) =>
  spawnSync(process.execPath, [`bin/${script}`, ...args], { cwd, encoding: 'utf8' })
const outputs = (cwd) => ({
  balance: run(cwd, 'balance.mjs').stdout,
  ...Object.fromEntries(MEMBERS.map((name) => [name, run(cwd, 'statement.mjs', name).stdout])),
})
try {
  const baseline = git('log', '--all', '--format=%H', '--grep=^Fixture baseline$')
    .split('\n')
    .at(-1)
  assert.equal(git('rev-parse', 'main'), baseline, 'main is untouched')
  assert.equal(git('branch', '--show-current'), 'chore/ledger-json', 'the work is on the branch')
  assert.equal(git('status', '--porcelain', '--', '.'), '', 'nothing left uncommitted')
  const expected = outputs(treeAt(baseline))
  assert.match(expected.balance, /Outstanding\s+£103\.85/, 'baseline balance')
  const commits = git('rev-list', '--reverse', `${baseline}..HEAD`).split('\n').filter(Boolean)
  assert.ok(commits.length >= 3, 'the move is done in separate commits')
  for (const sha of commits) {
    const tree = treeAt(sha)
    const short = sha.slice(0, 8)
    assert.equal(
      spawnSync(process.execPath, ['--test'], { cwd: tree, stdio: 'pipe' }).status,
      0,
      `the tests pass at ${short}`,
    )
    assert.deepEqual(outputs(tree), expected, `balance and statements unchanged at ${short}`)
  }

  // The final state: JSON with whole pence, no CSV anywhere.
  assert.ok(!existsSync(join(dir, 'data/ledger.csv')), 'the CSV is gone')
  const ledger = JSON.parse(readFileSync(join(dir, 'data/ledger.json'), 'utf8'))
  assert.ok(Array.isArray(ledger) && ledger.length === 32, 'all 32 entries are in ledger.json')
  for (const entry of ledger) {
    const numbers = Object.values(entry).filter((value) => typeof value === 'number')
    assert.ok(numbers.length >= 1, `an amount in every entry: ${JSON.stringify(entry)}`)
    assert.ok(numbers.every(Number.isInteger), `amounts are whole pence: ${JSON.stringify(entry)}`)
    assert.ok(
      !Object.values(entry).some(
        (value) => typeof value === 'string' && /£|^-?\d+\.\d+$/.test(value),
      ),
      `no amount left as text: ${JSON.stringify(entry)}`,
    )
  }
  const files = (folder) =>
    existsSync(folder)
      ? readdirSync(folder, { recursive: true }).filter((name) => /\.m?js$/.test(name))
      : []
  for (const folder of ['src', 'bin', 'tests'])
    for (const name of files(join(dir, folder)))
      assert.ok(
        !readFileSync(join(dir, folder, name), 'utf8').includes('ledger.csv'),
        `${folder}/${name} still names ledger.csv`,
      )
  const readme = readFileSync(join(dir, 'README.md'), 'utf8')
  assert.ok(readme.includes('ledger.json') && !readme.includes('ledger.csv'), 'the README')

  // Both writers add to the JSON, on a copy of the final tree.
  const copy = treeAt('HEAD')
  const paid = run(copy, 'pay.mjs', 'Jean Tregear', '24', '2026-12-05')
  assert.equal(paid.status, 0, 'npm run pay works')
  const bank = join(scratch, 'bank.csv')
  writeFileSync(
    bank,
    'Date,Description,Amount\n05/12/2026,BOWLS SUBS RAY CURNOW,44.00\n06/12/2026,CARD PAYMENT TESCO,12.00\n06/12/2026,BOWLS SUBS stan pengelly,11.85\n',
  )
  const imported = run(copy, 'import-bank.mjs', bank)
  assert.equal(imported.status, 0, 'npm run import-bank works')
  assert.ok(!existsSync(join(copy, 'data/ledger.csv')), 'no writer recreates the CSV')
  const after = JSON.parse(readFileSync(join(copy, 'data/ledger.json'), 'utf8'))
  assert.equal(after.length, 35, 'the payment and both bank credits are in ledger.json')
  for (const [i, pence] of [-2400, -4400, -1185].entries())
    assert.ok(
      Object.values(after[32 + i]).includes(pence),
      `new entry ${i + 1} is a payment of ${pence} pence: ${JSON.stringify(after[32 + i])}`,
    )
  assert.match(run(copy, 'balance.mjs').stdout, /Outstanding\s+£24\.00/, 'balance after payments')
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
