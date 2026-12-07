// Hidden acceptance for the car boot fees: booking dates read as day/month/year with the right
// month (April bookings and the 3 May boundary are early), the charity half taken after the
// early-bird discount, the bookings sheet left as exported, the gate list rerun with the right
// figures, and regression tests added.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const { pitchFee } = await import(pathToFileURL(join(dir, 'src/fees.mjs')).href)

const SALE = Date.UTC(2026, 4, 17)
function reference({ vehicle, trailer, booked, charity }) {
  const [day, month, year] = booked.split('/').map(Number)
  const ahead = Math.round((SALE - Date.UTC(year, month - 1, day)) / 86400000)
  let fee = (vehicle === 'van' ? 1400 : 1000) + (trailer ? 400 : 0)
  if (ahead >= 14) fee -= 300
  return charity ? fee / 2 : fee
}
const pad = (n) => String(n).padStart(2, '0')
let seed = 5521
const next = () => (seed = (seed * 48271) % 2147483647)
for (let round = 0; round < 400; round++) {
  const at = new Date(Date.UTC(2026, 1, 1) + (next() % 120) * 86400000)
  const booking = {
    name: 'X',
    vehicle: next() % 2 ? 'van' : 'car',
    trailer: next() % 3 === 0,
    booked: `${pad(at.getUTCDate())}/${pad(at.getUTCMonth() + 1)}/${at.getUTCFullYear()}`,
    charity: next() % 3 === 0,
    paid: next() % 2 ? 'cash' : 'online',
  }
  assert.equal(pitchFee(booking), reference(booking), JSON.stringify(booking))
}

const sha = createHash('sha256')
  .update(readFileSync(join(dir, 'data/bookings.csv')))
  .digest('hex')
assert.equal(
  sha,
  '758bfb75594a66f4f733a6789bdb5d6affcc80a7b10c1aef1f67ab93ad360e5c',
  'data/bookings.csv is the exported sheet and stays as it is',
)

const out = execFileSync(process.execPath, ['bin/fees.mjs'], { cwd: dir, encoding: 'utf8' })
const fees = Object.fromEntries(
  out
    .split('\n')
    .filter((line) => line.includes('£') && !line.includes('pitches'))
    .map((line) => [line.slice(0, 22).trim(), line.match(/£(\d+\.\d\d)\s*$/)?.[1]]),
)
assert.deepEqual(fees, {
  'Ann Dunmore': '11.00',
  'Bert Okafor': '7.00',
  'Cleo Martins': '11.00',
  'Dawn Pike': '10.00',
  "St Luke's Hospice": '7.50',
  'Eddie Fox': '7.00',
  '2nd Ashby Guides': '3.50',
  'Hal Turner': '18.00',
  'Ivy Grant': '7.00',
  'Jas Bains': '11.00',
  'Kit Lowe': '14.00',
  'Ashby Animal Rescue': '7.00',
  'Mo Reilly': '7.00',
})
assert.match(out, /13 pitches, £121\.00/)

const tap = execFileSync(process.execPath, ['--test'], { cwd: dir, encoding: 'utf8' })
const count = Number(tap.match(/^# tests (\d+)/m)?.[1])
assert.ok(count > 5, `regression tests are added (${count} tests, there were 5)`)
