import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assignSwarms, distanceKm } from '../src/assign.mjs'

const collector = (id, lat, lon, range = 10, perDay = 2) => ({ id, lat, lon, range, perDay })
const report = (id, lat, lon, day = '2026-06-01') => ({ id, lat, lon, day })

test('distance between two villages', () => {
  assert.equal(
    Math.round(distanceKm({ lat: 52.7, lon: -2.0 }, { lat: 52.8, lon: -2.0 }) * 100),
    1112,
  )
})

test('the nearest collector in range with room that day takes the swarm', () => {
  const collectors = [collector('far', 52.9, -2.0), collector('near', 52.71, -2.0, 10, 1)]
  const rows = assignSwarms(
    [report('s1', 52.7, -2.0), report('s2', 52.7, -2.0), report('s3', 52.7, -2.0, '2026-06-02')],
    collectors,
  )
  assert.deepEqual(rows, [
    { report: 's1', collector: 'near', km: 1.1 },
    { report: 's2', collector: 'unassigned', km: null },
    { report: 's3', collector: 'near', km: 1.1 },
  ])
})

test('the same distance goes to the collector listed first', () => {
  const rows = assignSwarms(
    [report('s1', 52.7, -2.0)],
    [collector('b', 52.71, -2.0), collector('a', 52.71, -2.0)],
  )
  assert.equal(rows[0].collector, 'b')
})
