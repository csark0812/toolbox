import { describe, expect, it } from 'vitest'
import { analyse } from '../smooth-states/scripts/analyse.mjs'

const box = (over = {}) => ({
  x: 0,
  y: 0,
  w: 400,
  h: 60,
  o: 1,
  loads: false,
  loader: 0,
  text: 'Row',
  name: 'p.row',
  control: false,
  ...over,
})

/** Frames 16ms apart; `at(i)` gives the elements on screen in frame i, by id. */
const run = (
  count,
  at,
  { input = -1e6, covered = () => false, top = () => 0, fresh = () => false } = {},
) => {
  let before = {}
  const frames = Array.from({ length: count }, (_, i) => {
    const now = at(i)
    const changes = Object.entries(now).map(([id, value]) => [Number(id), value])
    // A new document knows nothing of the last one, so it cannot say what went away.
    if (!fresh(i))
      for (const id of Object.keys(before)) if (!(id in now)) changes.push([Number(id), null])
    before = now
    return {
      at: i * 16,
      changes,
      input: i * 16 >= input ? input : -1e6,
      covered: covered(i),
      top: top(i),
      fresh: fresh(i),
      vw: 1000,
      vh: 800,
    }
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
        ? { 1: box({ h: 300, text: '', name: 'div.a', loads: true, loader: 9 }) }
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

  const loader = (id) =>
    box({ h: 300, text: '', loads: true, loader: id, name: 'div.skeleton', beat: 0, period: 1000 })

  it('fails a loader that takes over from another one in the same place', () => {
    const chain = (i) =>
      i < 40 ? { 1: loader(1) } : i < 80 ? { 2: restarted } : { 3: box({ h: 300 }) }
    let restarted = { ...loader(2), beat: 600, period: 1000 }
    expect(run(120, chain)).toContain('FAIL reload')
    restarted = loader(2) // an exact copy on the same beat: nobody can see the change
    expect(run(120, chain).filter((finding) => finding.startsWith('FAIL'))).toEqual([])
    const one = (i) => (i < 80 ? { 1: loader(1) } : { 3: box({ h: 300 }) })
    expect(run(120, one).filter((finding) => finding.startsWith('FAIL'))).toEqual([])
  })

  it('does not chain two loaders that sit side by side', () => {
    const beside = (i) =>
      i < 40 ? { 1: loader(1) } : i < 80 ? { 2: { ...loader(2), x: 500 } } : {}
    expect(run(120, beside)).not.toContain('FAIL reload')
  })

  it('fails content that gives way to a loader, unless the user asked', () => {
    const back = (i) => (i < 40 ? { 1: box(), 2: box({ y: 80, text: 'Two' }) } : { 3: loader(3) })
    expect(run(80, back)).toContain('FAIL backwards')
    expect(run(80, back, { input: 38 * 16 })).not.toContain('FAIL backwards')
    expect(run(80, back, { input: 5 * 16 })).not.toContain('FAIL backwards') // slow to answer a click
  })

  it('fails text fading over other text, but not over a skeleton', () => {
    const fade = (i) => Math.min(1, Math.max(0, (i - 30) / 15))
    const over = (under) => (i) => ({
      1: { ...under, o: 1 - fade(i) },
      2: box({ text: 'New', o: fade(i) }),
    })
    expect(run(80, over(box({ text: 'Old' })))).toContain('FAIL ghost')
    expect(run(80, over(loader(1)))).not.toContain('FAIL ghost')
  })

  // PostPrint's landing page typed its name in, dropped it for a moment and typed it in again. No
  // rule saw it: the letters were no loader, kept their place and were back within a second.
  const typedIn = (id, start, over) => (i) =>
    Object.fromEntries(
      [...'Logo'].map((text, n) => {
        const o = Math.min(1, Math.max(0, (i - start - n * 4) / 10))
        return [id + n, box({ name: 'span.letter', text, x: n * 30, w: 28, o, ...over })]
      }),
    )
  const twice = (id) => (i) => (i < 60 ? typedIn(1, 0) : typedIn(id, 60))(i)

  it('fails text that plays its entrance twice, once for the whole word', () => {
    expect(run(140, twice(11))).toEqual(['FAIL replay'])
    expect(run(140, twice(1))).toEqual(['FAIL replay'])
  })

  it('passes text that enters once, or whose copy fades in under it', () => {
    expect(run(140, typedIn(1, 0))).toEqual([])
    expect(
      run(140, (i) => ({ ...(i < 90 && typedIn(1, 0)(i)), ...(i >= 60 && typedIn(11, 60)(i)) })),
    ).toEqual([])
  })

  it('only asks for a look when text enters again after a click', () => {
    expect(run(140, twice(11), { input: 58 * 16 })).toEqual(['LOOK replay'])
  })

  it('passes text that stays away for a while, such as a page behind an open dialog', () => {
    const o = (i) =>
      i < 40 ? 1 : i < 50 ? (50 - i) / 10 : i < 160 ? 0 : Math.min(1, (i - 160) / 10)
    expect(run(220, (i) => ({ 1: box({ o: o(i) }) }))).toEqual([])
  })

  it('passes text that the scroll fades out and in, and text that comes back much later', () => {
    expect(run(140, twice(11), { top: (i) => Math.max(0, i - 50) })).toEqual([])
    expect(
      run(260, (i) => (i < 60 ? typedIn(1, 0)(i) : i < 150 ? {} : typedIn(11, 150)(i))),
    ).toEqual([])
  })

  it('sees the second entrance when the whole page loaded again', () => {
    expect(run(140, twice(11), { fresh: (i) => i === 60 })).toEqual(['FAIL replay'])
  })

  // The loading screen's logo and then the page's own logo, elsewhere: two entrances for one wait.
  const handedOver = (i) => ({
    ...(i < 90 && typedIn(1, 0, { y: 300 })(i)),
    ...(i >= 60 && typedIn(11, 60, { y: 600 })(i)),
  })

  it('fails words that enter in one place and then again in another as the first ones leave', () => {
    expect(run(180, handedOver)).toEqual(['FAIL replay'])
    expect(run(180, handedOver, { input: 58 * 16 })).toEqual([])
  })

  it('passes the same words in two places when the first ones stay, or never played in', () => {
    expect(
      run(180, (i) => ({
        ...typedIn(1, 0, { y: 300 })(i),
        ...(i >= 60 && typedIn(11, 60, { y: 600 })(i)),
      })),
    ).toEqual([])
    expect(
      run(180, (i) => ({
        ...(i < 90 && { 1: box({ text: 'Library', y: 300 }) }),
        ...(i >= 60 && { 2: box({ text: 'Library', y: 600, o: Math.min(1, (i - 60) / 10) }) }),
      })),
    ).toEqual([])
  })
})
