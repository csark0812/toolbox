// Hidden acceptance for the fun run results: a runner the start mat missed is timed from the
// start of their own wave (not always 09:30), categories go by age on race day (a birthday later
// in the year doesn't count yet, one on race day does), the results come out right, and the
// tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
assert.equal(
  execFileSync(process.execPath, ['bin/results.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    '  1    1  Marcus Hale          42:37  Senior',
    '  2    3  Jo Kirby             43:03  Senior',
    '  3    2  Priya Shah           43:59  Senior',
    '  4    4  Dan Morley           46:43  V40',
    '  5    5  Sue Lambert          49:19  V50',
    '  6   16  Faye Dunn            49:35  Senior',
    '  7    8  Ravi Menon           50:04  V40',
    '  8    6  Ken Abbott           50:47  V50',
    '  9   10  Tom Fenwick          51:40  V40',
    ' 10    9  Ellie Ward           52:15  Senior',
    ' 11   13  Beth Rowe            53:46  V40',
    ' 12    7  Gwen Price           54:47  V60',
    ' 13   14  Owen Pryce           55:05  V50',
    ' 14   11  Hannah Cole          56:44  Senior',
    ' 15   12  Alan Briggs          58:20  V60',
    '',
    'Senior  Marcus Hale 42:37',
    'V40     Dan Morley 46:43',
    'V50     Sue Lambert 49:19',
    'V60     Gwen Price 54:47',
    '',
  ].join('\n'),
  'results',
)
const { category, netSeconds } = await import(pathToFileURL(join(dir, 'src/results.mjs')).href)
assert.equal(netSeconds({ wave: 'B', startMat: '', finish: '10:30:00' }), 50 * 60, 'wave B gun')
assert.equal(netSeconds({ wave: 'A', startMat: '', finish: '10:30:00' }), 60 * 60, 'wave A gun')
assert.equal(netSeconds({ wave: 'B', startMat: '09:41:30', finish: '10:30:00' }), 2910, 'mat read')
assert.equal(category('1986-10-11'), 'V40', '40th birthday on race day')
assert.equal(category('1986-10-12'), 'Senior', '40th birthday the day after')
assert.equal(category('1966-12-31'), 'V50', '60th birthday in December')
assert.equal(category('1976-01-01'), 'V50', 'birthday earlier in the year')
assert.equal(category('1987-02-28'), 'Senior')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
