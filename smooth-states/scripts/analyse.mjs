// Finds choppy changes in the frames that film.mjs records. Pure, so it is tested without a browser.
const LEFT_BEHIND = 0.12 // a neighbouring frame moving this share of the step means it is a motion
const AFTER_INPUT_MS = 120 // a change this soon after a click or key is the answer to it
const FLASH_MS = 150
const CHAIN_MS = 120 // a loader this soon after another ended, in the same place, is the next one in a chain
const GHOST_MS = 60
const BRIEF_MS = 250
const BEAT_MS = 60
const REPLAY_MS = 1000 // text back on screen this soon after it left is the same showing, played again

const near = (a, b, by) => Math.abs((a ?? 0) - (b ?? 0)) <= by
/** Two pieces of a loader that nobody can tell apart: same place, same size, same point in the pulse. */
const looksSame = (a, b) =>
  a.name === b.name &&
  a.text === b.text &&
  ['x', 'y', 'w', 'h'].every((key) => near(a[key], b[key], 1)) &&
  near(a.o, b.o, 0.1) &&
  a.period === b.period &&
  (near(a.beat, b.beat, BEAT_MS) || near(Math.abs(a.beat - b.beat), a.period ?? 0, BEAT_MS))

/** A loader rebuilt in one frame as an exact copy keeps its old ids: on screen nothing changed. */
function sameLoaders(frame, state, ids, loaders) {
  const gone = new Map()
  for (const [id, box] of frame.changes) {
    const old = ids.get(id) ?? id
    if (!box && state.get(old)?.loader) gone.set(old, state.get(old))
  }
  if (!gone.size) return
  for (const [id, box] of frame.changes) {
    if (!box?.loader || state.has(ids.get(id) ?? id)) continue
    const twin = [...gone].find(([, old]) => looksSame(old, box))
    if (!twin) continue
    gone.delete(twin[0])
    ids.set(id, twin[0])
    loaders.set(box.loader, twin[1].loader)
  }
}

/** Frames arrive as changes; each gets the full set of elements on screen at that moment. */
function rebuild(frames) {
  let state = new Map()
  const ids = new Map()
  const loaders = new Map()
  return frames.map((message) => {
    // A new document starts from an empty page and reports only what came.
    const left = message.fresh ? [...state.keys()].map((id) => [id, null]) : []
    const frame = left.length ? { ...message, changes: [...left, ...message.changes] } : message
    const next = new Map(state)
    const gone = []
    const came = []
    sameLoaders(frame, state, ids, loaders)
    const kept = new Set(frame.changes.filter(([, box]) => box).map(([id]) => ids.get(id) ?? id))
    const changes = frame.changes
      .map(([id, box]) => [
        ids.get(id) ?? id,
        box && loaders.has(box.loader) ? { ...box, loader: loaders.get(box.loader) } : box,
      ])
      .filter(([id, box]) => box || !kept.has(id))
    for (const [id, box] of changes) {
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

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
/** The smaller of the two lies mostly on the other. */
const samePlace = (a, b) => overlap(a, b) > 0.3 * Math.min(a.w * a.h, b.w * b.h)

/** The box around everything in a list, or null. */
const around = (boxes) => {
  if (!boxes.length) return null
  const x = Math.min(...boxes.map((box) => box.x))
  const y = Math.min(...boxes.map((box) => box.y))
  return {
    x,
    y,
    w: Math.max(...boxes.map((box) => box.x + box.w)) - x,
    h: Math.max(...boxes.map((box) => box.y + box.h)) - y,
  }
}

/** Loaders on screen, grouped by the outermost loading element they belong to. */
const loadersIn = (frame) => {
  const groups = new Map()
  for (const box of frame.state.values())
    if (box.loader && shown(box, frame, 0.3))
      groups.set(box.loader, [...(groups.get(box.loader) ?? []), box])
  return groups
}

/** Loaders that took the place of another loader, or of content nobody asked to leave. */
function loaderChains(all) {
  const found = []
  const started = new Map()
  const last = new Map()
  for (const [i, frame] of all.entries()) {
    for (const [id, boxes] of loadersIn(frame)) {
      if (!started.has(id))
        started.set(id, { at: frame.at, i, place: around(boxes), look: boxes[0].name })
      last.set(id, { at: frame.at, place: around(boxes), look: boxes[0].name })
    }
  }
  for (const [id, start] of started) {
    const before = [...last].find(
      ([other, end]) =>
        other !== id &&
        started.get(other).at < start.at &&
        Math.abs(end.at - start.at) < CHAIN_MS &&
        samePlace(end.place, start.place),
    )
    if (before) found.push({ kind: 'reload', at: start.at, look: start.look, from: before[1].look })
    const earlier = all[start.i - 1]
    if (before || !earlier || start.at - all[start.i].input < CHAIN_MS * 4) continue
    // Content from before the last click is what the user is leaving, so a loader may replace it.
    const { input } = all[start.i]
    const asked = all.findLast((frame) => frame.at <= input)?.state
    const replaced = all[start.i].gone.filter(
      ([id, box]) =>
        !asked?.has(id) &&
        box?.text &&
        !box.loader &&
        shown(box, earlier, 0.5) &&
        overlap(box, start.place) > 0.5 * box.w * box.h,
    )
    if (replaced.length > 1)
      found.push({ kind: 'backwards', at: start.at, look: start.look, from: label(replaced[0][1]) })
  }
  return found
}

/** Text that had fully arrived, went away for a moment and played its entrance again in the same place. */
function replays(all) {
  const lives = new Map()
  const found = []
  let input = -Infinity
  for (const frame of all) {
    input = Math.max(input, frame.input || -Infinity)
    const boxes = [...frame.state.values()].filter(
      (box) => box.text && !box.loader && !box.hidden && inView(box, frame),
    )
    // The strongest first: while one copy can still be read, another fading in under it is no replay.
    for (const box of boxes.sort((a, b) => b.o - a.o)) {
      const key = `${box.name} ${box.text}`
      const known = lives.get(key) ?? []
      const life = known.find((one) => samePlace(one.box, box))
      if (box.o >= 0.9) {
        if (life?.low && life.lowTo - life.low < REPLAY_MS)
          found.push({ from: life.low, to: frame.at, box, asked: input > life.since })
        if (!life)
          lives.set(key, [...known, { box, since: frame.at, full: frame.at, top: frame.top }])
        else {
          if (life.low || frame.at - life.full > REPLAY_MS) life.since = frame.at
          Object.assign(life, { box, full: frame.at, top: frame.top, low: 0 })
        }
      } else if (box.o <= 0.3 && life?.low) life.lowTo = frame.at
      else if (box.o <= 0.3 && life && life.full < frame.at) {
        // The scroll may fade text out and in; that is a motion the reader drives.
        if (frame.at - life.full < REPLAY_MS && life.top === frame.top)
          life.low = life.lowTo = frame.at
      }
    }
  }
  const groups = []
  for (const one of found.sort((a, b) => a.from - b.from)) {
    const group = groups.at(-1)
    if (group && one.from - group.from < 50) {
      group.boxes.push(one.box)
      group.to = Math.max(group.to, one.to)
    } else groups.push({ from: one.from, to: one.to, asked: one.asked, boxes: [one.box] })
  }
  return groups
}
/** Text that played its entrance, and then again as a copy elsewhere that took over as it left. */
function handovers(all) {
  const lives = new Map()
  const found = []
  for (const frame of all) {
    for (const [id, box] of frame.state) {
      if (!box.text || box.loader || box.hidden || !inView(box, frame)) continue
      const life = lives.get(id) ?? { box }
      lives.set(id, life)
      if (box.o <= 0.3 && !life.full) life.low ??= frame.at
      if (box.o >= 0.9 && life.low !== undefined) {
        life.full ??= frame.at
        Object.assign(life, { box, last: frame.at, input: Math.max(life.input ?? 0, frame.input) })
      }
    }
  }
  const end = all.at(-1).at
  const played = [...lives.values()].filter((life) => life.full)
  const isCopy = (one, next) => one.box.text === next.box.text && one.box.name === next.box.name
  for (const next of played) {
    // A copy that took the same place is a replay or a fade, not a move to somewhere else.
    if (played.some((one) => one !== next && isCopy(one, next) && samePlace(one.box, next.box)))
      continue
    const first = played.find(
      (one) =>
        isCopy(one, next) &&
        one.full < next.low &&
        one.last < end - 100 &&
        next.low - one.last < REPLAY_MS &&
        one.last - next.full < REPLAY_MS &&
        next.last > one.last &&
        next.input < one.full,
    )
    if (first) found.push({ to: next.full, box: next.box })
  }
  return found.length
    ? [{ to: Math.max(...found.map((one) => one.to)), boxes: found.map((one) => one.box) }]
    : []
}
/** What a group of pieces says: a word whose letters are separate elements reads as the word. */
const wordsOf = (boxes) => {
  const inOrder = boxes
    .toSorted((a, b) => (Math.abs(a.y - b.y) > a.h / 2 ? a.y - b.y : a.x - b.x))
    .map((box) => box.text)
  return inOrder.join(inOrder.every((text) => text.length === 1) ? '' : ' ').slice(0, 60)
}

/** Text fading out under other text that fades in: both can be read at once, so neither can. */
function ghosts(all) {
  const spans = new Map()
  for (const [i, frame] of all.entries()) {
    const fading = [...frame.state].filter(
      ([id, box]) =>
        box.text &&
        !box.loader &&
        shown(box, frame, 0.15) &&
        box.o < 0.95 &&
        box.o !== all[i - 1]?.state.get(id)?.o,
    )
    const readable = [...frame.state].filter(
      ([, box]) => box.text && !box.hidden && !box.loader && shown(box, frame, 0.15),
    )
    const pair = fading.flatMap(([id, box]) =>
      readable
        .filter(
          ([other, under]) =>
            other !== id &&
            (box.text !== under.text ||
              Math.abs(box.h - under.h) > 1 ||
              Math.abs(box.x - under.x) > 1) &&
            !within(box, under, id, other, frame) &&
            samePlace(box, under),
        )
        .map(([, under]) => [box, under]),
    )[0]
    if (!pair) continue
    const span = [...spans.values()].at(-1)
    if (span && frame.at - span.to < 60) span.to = frame.at
    else spans.set(frame.at, { from: frame.at, to: frame.at, pair })
  }
  return [...spans.values()].filter((span) => span.to - span.from >= GHOST_MS)
}
/** A label inside a link or button lies on its parent, which is one piece of text, not two. */
const within = (box, under, id, other, frame) =>
  box.o === under.o && frame.state.get(id).name !== frame.state.get(other).name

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
    const segment = segments.findLast((one) => at >= one.start) ?? segments[0]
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
    if (
      visibleArea(frame.gone, all[i - 1]) > least &&
      visibleArea(frame.came, frame) > least &&
      frame.gone.some(([, box]) => box?.loads)
    )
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
  for (const chain of loaderChains(all))
    add(
      'FAIL',
      chain.kind,
      chain.at,
      chain.look,
      chain.kind === 'reload'
        ? `a second loader (${chain.look}) took over from another (${chain.from}) in the same place: one wait must have one look`
        : `content (${chain.from}) was replaced by a loader (${chain.look}) that nobody asked for: it was shown too early`,
    )
  for (const group of replays(all))
    add(
      group.asked ? 'LOOK' : 'FAIL',
      'replay',
      group.to, // the frame shows the second entrance, not the empty moment before it
      group.boxes[0].name,
      `"${wordsOf(group.boxes)}" had arrived, went away and played its entrance again in the same place`,
    )
  for (const group of handovers(all))
    add(
      'FAIL',
      'replay',
      group.to, // the frame shows the second entrance, not the empty moment before it
      group.boxes[0].name,
      `"${wordsOf(group.boxes)}" played its entrance in one place and then again in another: one wait must have one entrance`,
    )
  for (const ghost of ghosts(all))
    add(
      'FAIL',
      'ghost',
      ghost.from,
      ghost.pair[0].name,
      `two texts were readable on top of each other for ${Math.round(ghost.to - ghost.from)}ms: ${ghost.pair.map(label).join(' and ')}`,
    )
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
