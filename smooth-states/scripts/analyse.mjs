// Finds choppy changes in the frames that film.mjs records. Pure, so it is tested without a browser.
const LEFT_BEHIND = 0.12 // a neighbouring frame moving this share of the step means it is a motion
const AFTER_INPUT_MS = 120 // a change this soon after a click or key is the answer to it
const FLASH_MS = 150
const BRIEF_MS = 250

/** Frames arrive as changes; each gets the full set of elements on screen at that moment. */
function rebuild(frames) {
  let state = new Map()
  return frames.map((frame) => {
    const next = new Map(state)
    const gone = []
    const came = []
    for (const [id, box] of frame.changes) {
      if (box) {
        if (!state.has(id)) came.push([id, box])
        next.set(id, box)
      } else {
        gone.push([id, state.get(id)])
        next.delete(id)
      }
    }
    state = next
    return { ...frame, state: next, gone, came }
  })
}

const inView = (box, frame) => box.y < frame.top + frame.vh && box.y + box.h > frame.top
const shown = (box, frame, opacity = 0.15) => box && box.o > opacity && inView(box, frame)
const label = (box) => `${box.name}${box.text ? ` "${box.text}"` : ''}`

/** How far an element moved (or grew, with keys w and h) between frame i-1 and frame i. */
const change = (all, i, id, [a, b]) => {
  const from = all[i - 1]?.state.get(id)
  const to = all[i]?.state.get(id)
  return from && to ? Math.max(Math.abs(to[a] - from[a]), Math.abs(to[b] - from[b])) : 0
}
const isOneFrame = (all, i, id, keys, size) =>
  [i - 2, i - 1, i + 1, i + 2].every((j) => change(all, j, id, keys) <= size * LEFT_BEHIND)

/** Elements that moved in one frame, also when a re-render replaced them with a copy elsewhere. */
function movedAt(all, i) {
  const frame = all[i]
  const before = all[i - 1]
  const moved = []
  for (const [id, box] of frame.state) {
    const from = before.state.get(id)
    if (!shown(from, before) || !shown(box, frame)) continue
    const size = change(all, i, id, ['x', 'y'])
    const sidewaysFromNewText = from.text !== box.text && Math.abs(box.y - from.y) < 4
    if (size >= 4 && !sidewaysFromNewText && isOneFrame(all, i, id, ['x', 'y'], size))
      moved.push({ size, box })
  }
  const same = (box) => (other) => other[1].text === box.text && other[1].name === box.name
  for (const [, box] of frame.gone) {
    if (!box?.text || !shown(box, before)) continue
    const copies = frame.came.filter(same(box))
    if (copies.length !== 1 || frame.gone.filter(same(box)).length !== 1) continue
    const copy = copies[0][1]
    const size = Math.max(Math.abs(copy.x - box.x), Math.abs(copy.y - box.y))
    if (size >= 4 && shown(copy, frame)) moved.push({ size, box: copy })
  }
  return moved.sort((a, b) => b.size - a.size)
}

const visibleArea = (list, frame) =>
  list
    .filter(([, box]) => shown(box, frame, 0.8))
    .reduce((sum, [, box]) => sum + Math.min(box.w * box.h, frame.vw * frame.vh), 0)

/** Groups of elements that were on screen only briefly. */
function brief(all) {
  const lives = new Map()
  for (const frame of all)
    for (const [id, box] of frame.state) {
      // Time off screen counts too: an element that slides past the edge of the window did not flash.
      if (box.o <= 0.3 || (box.late && !box.text)) continue
      const life = lives.get(id) ?? { from: frame.at, seen: false }
      lives.set(id, { ...life, to: frame.at, box, seen: life.seen || inView(box, frame) })
    }
  const groups = new Map()
  for (const life of lives.values()) {
    const area = life.box.w * life.box.h
    const lasted = life.to - life.from
    if (!life.seen || lasted >= BRIEF_MS || life.to > all.at(-1).at - 350 || area < 300) continue
    const key = Math.round(life.to / 40)
    const group = groups.get(key) ?? { count: 0, area: 0 }
    groups.set(
      key,
      area > group.area
        ? { ...life, lasted, area, count: group.count + 1 }
        : { ...group, count: group.count + 1 },
    )
  }
  return [...groups.values()]
}

/** Times in one step at which a loading state on screen ended. */
function loadingEnds(all, segment) {
  let on = new Set()
  const ends = []
  for (const frame of all) {
    if (frame.at < segment.start || frame.at > segment.end) continue
    const now = new Set(
      [...frame.state].filter(([, box]) => box.loads && shown(box, frame, 0.3)).map(([id]) => id),
    )
    if ([...on].some((id) => !now.has(id)) && (!ends.length || frame.at - ends.at(-1) > 100))
      ends.push(frame.at)
    on = now
  }
  return ends
}

export function analyse(frames, segments) {
  if (!frames.length) return []
  const all = rebuild(frames)
  const findings = []
  const add = (level, kind, at, subject, text) => {
    const segment = segments.find((one) => at >= one.start && at <= one.end) ?? segments.at(-1)
    findings.push({
      level,
      kind,
      step: segment.name,
      ms: Math.round(at - segment.start),
      at,
      subject,
      text,
    })
  }
  const covered = (i) => all.slice(Math.max(0, i - 1), i + 4).some((frame) => frame.covered)
  for (let i = 1; i < all.length; i++) {
    const frame = all[i]
    if (frame.at - all[i - 1].at > 400 || covered(i)) continue
    const answersInput = frame.at - frame.input < AFTER_INPUT_MS
    const level = answersInput ? 'LOOK' : 'FAIL'
    const moved = movedAt(all, i)
    if (moved.length)
      add(
        level,
        'jump',
        frame.at,
        moved[0].box.name,
        `${moved.length} element(s) moved up to ${moved[0].size}px in one frame, e.g. ${label(moved[0].box)}`,
      )
    for (const [id, box] of frame.state) {
      const size = box.control && shown(box, frame, 0.5) ? change(all, i, id, ['w', 'h']) : 0
      if (size >= 4 && isOneFrame(all, i, id, ['w', 'h'], size))
        add(
          level,
          'resize',
          frame.at,
          box.name,
          `${label(box)} changed size by ${size}px in one frame`,
        )
    }
    const least = frame.vw * frame.vh * 0.05
    if (visibleArea(frame.gone, all[i - 1]) > least && visibleArea(frame.came, frame) > least)
      add(
        'LOOK',
        'cut',
        frame.at,
        frame.came[0][1].name,
        `${frame.gone.length} elements were swapped for ${frame.came.length} in one frame, with no fade`,
      )
  }
  for (const group of brief(all)) {
    const index = all.findIndex((frame) => frame.at >= group.from)
    if (covered(index)) continue
    add(
      group.lasted < FLASH_MS ? 'FAIL' : 'LOOK',
      'flash',
      group.from,
      group.box.name,
      `${group.count} element(s) showed for only ${Math.round(group.lasted)}ms, e.g. ${label(group.box)}`,
    )
  }
  for (const segment of segments) {
    const ends = loadingEnds(all, segment)
    if (ends.length > 2)
      add(
        'LOOK',
        'waves',
        ends[0],
        segment.name,
        `${ends.length} loading states ended one after another, at ${ends.map((at) => Math.round(at - segment.start)).join(', ')}ms`,
      )
  }
  return findings.sort((a, b) => a.at - b.at)
}
