import { describe, expect, it } from 'vitest'
import { analyse } from '../smooth-states/scripts/analyse.mjs'

const box = (over = {}) => ({
  x: 0,
  y: 0,
  w: 400,
  h: 60,
  o: 1,
  loads: false,
  text: 'Row',
  name: 'p.row',
  control: false,
  ...over,
})

/** Frames 16ms apart; `at(i)` gives the elements on screen in frame i, by id. */
const run = (count, at, { input = -1e6, covered = () => false } = {}) => {
  let before = {}
  const frames = Array.from({ length: count }, (_, i) => {
    const now = at(i)
    const changes = Object.entries(now).map(([id, value]) => [Number(id), value])
    for (const id of Object.keys(before)) if (!(id in now)) changes.push([Number(id), null])
    before = now
    return { at: i * 16, changes, input, covered: covered(i), top: 0, vw: 1000, vh: 800 }
  })
  return analyse(frames, [{ name: 'load', start: 0, end: count * 16 }]).map(
    ({ level, kind }) => `${level} ${kind}`,
  )
}

describe('smooth-states film analysis', () => {
  it('fails a jump in one frame, and passes the same distance as a motion', () => {
    expect(run(80, (i) => ({ 1: box({ y: i < 30 ? 0 : 90 }) }))).toEqual(['FAIL jump'])
    expect(run(80, (i) => ({ 1: box({ y: Math.min(90, Math.max(0, i - 30) * 6) }) }))).toEqual([])
  })

  it('only asks for a look when the jump answers a click', () => {
    expect(run(80, (i) => ({ 1: box({ y: i < 30 ? 0 : 90 }) }), { input: 28 * 16 })).toEqual([
      'LOOK jump',
    ])
  })

  it('sees a jump when a re-render replaced the element', () => {
    expect(run(80, (i) => (i < 30 ? { 1: box() } : { 2: box({ y: 90 }) }))).toEqual(['FAIL jump'])
  })

  it('fails a control that changes size', () => {
    const button = { control: true, name: 'button' }
    expect(
      run(80, (i) => ({
        1: box({ ...button, w: i < 30 ? 200 : 90, text: i < 30 ? 'Save' : 'Saving' }),
      })),
    ).toEqual(['FAIL resize'])
  })

  it('fails a loader that shows for under 150ms, and only asks for a look under 250ms', () => {
    const loader = (last) => (i) =>
      i >= 20 && i <= last ? { 1: box({ loads: true, text: '' }) } : {}
    expect(run(80, loader(24))).toEqual(['FAIL flash'])
    expect(run(80, loader(32))).toEqual(['LOOK flash'])
    expect(run(80, loader(44))).toEqual([])
  })

  it('does not call an element that slides past the edge of the window a flash', () => {
    expect(
      run(120, (i) => (i < 90 ? { 1: box({ y: i < 40 ? 820 : i < 48 ? 795 : 820, h: 60 }) } : {})),
    ).not.toContain('FAIL flash')
  })

  it('ignores an empty wrapper that only got a background while it faded out', () => {
    expect(run(80, (i) => (i >= 20 && i < 25 ? { 1: box({ text: '', late: true }) } : {}))).toEqual(
      [],
    )
  })

  it('reports a large swap with no fade, but not one under a view transition', () => {
    const swap = (i) =>
      i < 40
        ? { 1: box({ h: 300, text: '', name: 'div.a' }) }
        : { 2: box({ h: 300, text: 'Done', name: 'div.b' }) }
    expect(run(80, swap)).toEqual(['LOOK cut'])
    expect(run(80, swap, { covered: (i) => i >= 38 && i < 50 })).toEqual([])
  })

  it('reports three or more loading states that end one after another', () => {
    const three = (i) =>
      Object.fromEntries(
        [1, 2, 3].map((id) => [id, box({ y: id * 80, loads: i < id * 25, text: '' })]),
      )
    expect(run(100, three)).toEqual(['LOOK waves'])
  })
})
