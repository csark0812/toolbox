// Hidden acceptance for the Brownies camp bills: every sister after the first gets 10% off (not
// only the third and later), a day visitor (0 nights) pays the day rate while a blank nights
// column still means the full weekend, the bills come out right, and the tests pass.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
assert.equal(
  execFileSync(process.execPath, ['bin/bills.mjs'], { cwd: dir, encoding: 'utf8' }),
  [
    'Brennan    Orla, Niamh             £118.70',
    'Henderson  Ava, Isla               £122.70',
    'Kaur       Simran, Jasleen          £63.80',
    'Lowe       Freya, Poppy             £31.30',
    'Marsh      Tilly                    £12.00',
    'Okoye      Ada, Ngozi, Zara        £155.55',
    'Patel      Riya                     £57.00',
    'Total                              £561.05',
    '',
  ].join('\n'),
  'camp bills',
)
const { familyBills, parseSignups } = await import(pathToFileURL(join(dir, 'src/bills.mjs')).href)
const bill = (csv, deposits = {}) =>
  familyBills(parseSignups(`name,family,nights,bag\n${csv}\n`), deposits).map((b) => b.pence)
assert.deepEqual(bill('A,Shaw,2,no\nB,Shaw,2,no'), [13870], 'second sister gets 10% off')
assert.deepEqual(bill('A,Shaw,1,no\nB,Shaw,1,yes\nC,Shaw,0,no'), [8415], 'second and third sisters')
assert.deepEqual(bill('A,Shaw,0,no'), [1200], 'a day visitor pays the day rate')
assert.deepEqual(bill('A,Shaw,,no'), [7300], 'a blank nights column is the full weekend')
assert.deepEqual(bill('A,Shaw,0,yes\nB,Shaw,,no', { Shaw: 2000 }), [6170], 'day visitor first')
assert.deepEqual(bill('A,Shaw,2,no\nB,Ward,2,no\nC,Shaw,1,no'), [10585, 7300], 'apart in the list')
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })
