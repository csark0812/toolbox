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
  {
    input = -1e6,
    covered = () => false,
    top = () => 0,
    fresh = () => false,
    extra = () => ({}),
  } = {},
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
      ...extra(i),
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
        1: box({ ...button, w: i < 30 ? 200 : 90, text: 'Save' }),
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

  it('fails a loader that ends as another starts elsewhere, but not two that load side by side', () => {
    const beside = (i) =>
      i < 40 ? { 1: loader(1) } : i < 80 ? { 2: { ...loader(2), x: 500 } } : {}
    expect(run(120, beside)).toContain('FAIL reload')
    const together = (i) => ({
      ...(i < 40 ? { 1: loader(1) } : { 3: box({ h: 300 }) }),
      ...(i < 80 ? { 2: { ...loader(2), x: 500 } } : { 4: box({ h: 300, x: 500 }) }),
    })
    expect(run(120, together)).not.toContain('FAIL reload')
  })

  it('does not count a redrawn heading as the content of the first loader', () => {
    const page = (second) => (i) =>
      i < 40
        ? { 5: box({ y: 700, text: 'Library' }), 1: loader(1) }
        : { 6: box({ y: 700, text: second }), 2: { ...loader(2), x: 500 } }
    expect(run(80, page('Library'))).toContain('FAIL reload')
    expect(run(80, page('Abstract'))).not.toContain('FAIL reload')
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
    const dialog = box({ y: 400, text: 'Delete it?' })
    expect(run(220, (i) => ({ 1: box({ o: o(i) }), 2: dialog }))).toEqual([])
  })

  it('passes text that the scroll fades out and in, and text that comes back much later', () => {
    expect(run(140, twice(11), { top: (i) => Math.max(0, i - 50) })).toEqual([])
    expect(
      run(260, (i) => ({
        99: box({ y: 400, text: 'Still here' }),
        ...(i < 60 ? typedIn(1, 0)(i) : i < 150 ? {} : typedIn(11, 150)(i)),
      })),
    ).toEqual([])
  })

  it('fails a page that loads itself again, once for all it shows twice', () => {
    expect(run(140, twice(11), { fresh: (i) => i === 60 })).toEqual(['FAIL reload'])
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

  // Something that stays, so that only the thing under test comes and goes.
  const rest = { 99: box({ y: 600, text: 'Still here' }) }
  const picture = (over) => box({ text: '', name: 'img', mark: 'picture 1', w: 120, ...over })

  it('knows a picture by what it shows: twice in one place, or on the splash and then the page', () => {
    const fade = (i, start) => Math.min(1, Math.max(0, (i - start) / 10))
    const inPlace = (i) => ({ ...rest, [i < 60 ? 1 : 2]: picture({ o: fade(i, i < 60 ? 0 : 60) }) })
    expect(run(140, inPlace)).toEqual(['FAIL replay'])
    const moved = (mark) => (i) => ({
      ...rest,
      ...(i < 90 && { 1: picture({ y: 300, o: fade(i, 0) }) }),
      ...(i >= 60 && { 2: picture({ name: 'img.big', w: 240, h: 120, mark, o: fade(i, 60) }) }),
    })
    expect(run(180, moved('picture 1'))).toEqual(['FAIL replay'])
    expect(run(180, moved('picture 2'))).toEqual([])
  })

  const gone = (from, to) => (i) => ({ ...rest, ...((i < from || i >= to) && { 1: box() }) })

  it('fails content that goes and comes back with no fade, for one frame or for most of a second', () => {
    expect(run(200, gone(60, 61))).toEqual(['FAIL blink'])
    expect(run(200, gone(60, 120))).toEqual(['FAIL blink'])
    expect(run(200, gone(60, 126))).toEqual([]) // 1040ms: a new showing
  })

  it('asks for a look when a click came first, and passes what a second click brought back', () => {
    expect(run(200, gone(60, 80), { input: 58 * 16 })).toEqual(['LOOK blink'])
    expect(run(200, gone(60, 80), { input: 70 * 16 })).toEqual([])
  })

  it('folds what repeats on an even beat into one look', () => {
    const blinking = (i) => ({ ...rest, ...(i % 40 < 20 && { 1: box() }) })
    expect(run(200, blinking)).toEqual(['LOOK blink'])
  })

  it('does not take three faults of the same moment for a repeat', () => {
    const three = (i) => {
      const at = i < 40 ? 0 : 10
      const beat = i < 40 ? 0 : 600
      return Object.fromEntries(
        [0, 1, 2].map((n) => [
          at + n + 1,
          { ...loader(at + n + 1), y: n * 100, h: 60, beat, w: i < 40 ? 400 : 380 },
        ]),
      )
    }
    expect(run(120, three).filter((one) => one === 'FAIL reload')).toHaveLength(3)
  })

  it('only asks for a look when words take turns in one place', () => {
    const turns = (i) => ({ ...rest, 1: box({ text: i >= 100 && i < 140 ? 'calm' : 'fast' }) })
    expect(run(200, turns)).toEqual(['LOOK blink'])
  })

  const play = (over) => ({ ...box(), key: 'h1 Acme', motion: 'wipe', ms: 400, ...over })
  const playsAt = (list) => ({ extra: (i) => ({ plays: list[i] ?? [] }) })
  const still = () => ({ 1: box() })

  it('fails the same entrance played twice though the element never faded', () => {
    expect(run(300, still, playsAt({ 5: [play()], 60: [play()] }))).toEqual(['FAIL replay'])
    expect(run(300, still, playsAt({ 5: [play()], 60: [play({ motion: 'shake' })] }))).toEqual([])
    expect(run(300, still, playsAt({ 5: [play()], 60: [play({ y: 300 })] }))).toEqual([])
    expect(run(300, still, playsAt({ 5: [play()], 250: [play()] }))).toEqual([]) // 3.9s later
  })

  it('fails a loader that comes back after a gap, but not one for a second click', () => {
    const twiceLoading = (i) => ({
      ...rest,
      ...(i < 40 && { 1: loader(1) }),
      ...(i >= 60 && i < 100 && { 2: loader(2) }),
      ...(i >= 100 && { 3: box({ h: 300 }) }),
    })
    expect(run(160, twiceLoading)).toContain('FAIL reload')
    expect(run(160, twiceLoading, { input: 50 * 16 })).not.toContain('FAIL reload')
  })

  it('fails an empty moment of 100ms between two states, not a shorter one', () => {
    const screens = (back) => (i) =>
      i < 60 ? { 1: box({ h: 300 }) } : i < back ? {} : { 2: box({ h: 300, text: 'Library' }) }
    expect(run(140, screens(67))).toEqual(['FAIL blank'])
    expect(run(140, screens(66))).toEqual([])
    expect(run(140, screens(80), { input: 58 * 16 })).toEqual(['LOOK blank'])
  })

  it('fails a loader whose place stays empty before its content, with the page around it', () => {
    const late = (i) => ({
      ...rest,
      ...(i < 40 && { 1: loader(1) }),
      ...(i >= 60 && { 2: box({ h: 300 }) }),
    })
    expect(run(140, late)).toEqual(['FAIL blank'])
  })

  it('asks about words that were replaced before they could be read', () => {
    const header = (at) => (i) => ({ ...rest, 1: box({ text: i < at ? 'Log in' : 'Library' }) })
    expect(run(200, header(40))).toEqual(['LOOK swap'])
    expect(run(200, header(100))).toEqual([]) // 1.6s: long enough to be meant
    expect(run(200, header(40), { input: 20 * 16 })).toEqual([])
    const count = (i) => ({ ...rest, 1: box({ text: i < 40 ? '3 papers' : '4 papers' }) })
    expect(run(200, count)).toEqual([])
  })

  it('fails a page that jumps between light and dark, not one that fades', () => {
    const light = (of) => ({ extra: (i) => ({ light: of(i) }) })
    expect(
      run(
        100,
        still,
        light((i) => (i < 30 ? 1 : 0.1)),
      ),
    ).toEqual(['FAIL flash'])
    expect(
      run(
        100,
        still,
        light((i) => Math.max(0.1, 1 - i / 50)),
      ),
    ).toEqual([])
  })

  it('fails a progress bar that loses ground', () => {
    const bar = (w) => (i) => ({ 1: box({ text: '', bar: true, h: 12, w: w(i) }) })
    expect(
      run(
        100,
        bar((i) => (i < 50 ? i * 6 : 100 + i)),
      ),
    ).toEqual(['FAIL backwards'])
    expect(
      run(
        100,
        bar((i) => 10 + i * 6),
      ),
    ).toEqual([])
  })

  it('only asks about a page that sent itself to another address', () => {
    const url = (to) => ({
      fresh: (i) => i === 60,
      extra: (i) => ({ url: i < 60 ? '/' : to }),
    })
    expect(run(140, still, url('/'))).toEqual(['FAIL reload'])
    expect(run(140, still, url('/login'))).toEqual(['LOOK reload'])
    expect(run(140, still, { ...url('/login'), input: 58 * 16 })).toEqual([])
  })
})
