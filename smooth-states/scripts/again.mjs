// Finds what the page did a second time, or showed too soon: something that left and came back, an
// entrance that played twice, a wait with two loaders, an empty moment between two states.
import { around, inView, label, loadersIn, overlap, samePlace, shown } from './boxes.mjs'

const AWAY_MS = 1000 // back on screen this soon after it left is the same showing
const REPLAY_MS = 3000 // the same entrance this soon after the last one is the same opening of the page
const ASKED_MS = 2500 // what follows a click this soon may be its answer
const BLANK_MS = 100
const HANDOVER_MS = 120
const SWAP_MS = 1500 // a text that lived shorter than this was replaced before it was read
const WINDOW = 0.6 // a box this share of the window is a background, not content

/** What makes two elements the same thing to a reader: the same picture, or the same words. */
const keyOf = (box) =>
  box.mark || (box.text?.length > 1 ? box.text : `${box.name} ${box.text ?? ''}`)
const isContent = (box, frame) =>
  !box.loader && box.w * box.h >= 100 && box.w * box.h < WINDOW * frame.vw * frame.vh
/** The user acted after `from`, so what happened by `to` is the answer; before it, it may be. */
const answers = (input, from, to) => {
  if (input > from && input <= to) return 'yes'
  return from - input < ASKED_MS ? 'maybe' : 'no'
}

/** Things that had arrived, left the screen for a moment and came back to the same place. */
export function returns(all) {
  const spots = new Map()
  const found = []
  for (const frame of all) {
    if (frame.covered || frame.reloaded) spots.clear()
    const best = new Map()
    for (const box of frame.state.values()) {
      if (!isContent(box, frame) || !inView(box, frame)) continue
      const key = keyOf(box)
      best.set(key, [...(best.get(key) ?? []), box])
    }
    const readable = [...best.values()]
      .flat()
      .filter((box) => box.text && !box.hidden && box.o > 0.5)
    for (const [key, places] of spots) {
      const now = best.get(key) ?? []
      for (const spot of places) {
        const here = now.filter((box) => samePlace(box, spot.box))
        const box = here.sort((a, b) => b.o - a.o)[0]
        const elsewhere = now.some((other) => !here.includes(other) && other.o > 0.3)
        if (box?.hidden || frame.top !== spot.top || (!box && elsewhere)) places.delete(spot)
        else if ((box?.o ?? 0) <= 0.3) {
          spot.left ??= frame.at
          spot.low = frame.at
          // Other words took its place meanwhile: it may be a headline that takes turns.
          spot.stood ||= readable.some((one) => keyOf(one) !== key && samePlace(one, spot.box))
          if (spot.low - spot.left > AWAY_MS) places.delete(spot)
        } else if (box.o >= 0.9) {
          if (spot.left !== undefined) {
            const answer = answers(frame.input, spot.left, spot.low)
            const asked = spot.stood && answer === 'no' ? 'maybe' : answer
            const cut = frame.at - spot.low < 40
            if (asked !== 'yes')
              found.push({ from: spot.left, back: spot.low, at: frame.at, box, asked, cut })
            spot.left = undefined
            spot.stood = false
          }
          spot.box = box
        }
      }
    }
    for (const [key, boxes] of best)
      for (const box of boxes) {
        if (box.hidden || box.o < 0.9) continue
        const places = spots.get(key) ?? spots.set(key, new Set()).get(key)
        if (![...places].some((spot) => samePlace(spot.box, box)))
          places.add({ box, top: frame.top })
      }
  }
  return together(found)
}

/** Entrances of the same thing, in one place and then in another, as the first one leaves. */
export function handovers(all) {
  const lives = new Map()
  for (const frame of all) {
    for (const [id, box] of frame.state) {
      if (!isContent(box, frame) || box.hidden || !inView(box, frame)) continue
      const life = lives.get(id) ?? { box }
      lives.set(id, life)
      if (box.o <= 0.3 && life.full === undefined) life.low ??= frame.at
      if (box.o >= 0.9 && life.low !== undefined) {
        life.full ??= frame.at
        Object.assign(life, { box, last: frame.at, input: Math.max(life.input ?? 0, frame.input) })
      }
    }
  }
  const end = all.at(-1).at
  const played = [...lives.values()].filter((life) => life.full !== undefined)
  const found = []
  const isCopy = (one, next) => keyOf(one.box) === keyOf(next.box)
  for (const next of played) {
    if (!next.box.text && !next.box.mark) continue // a plain shape is not one thing in two places
    // A copy that took the same place is a return or a fade, not a move to somewhere else.
    if (played.some((one) => one !== next && isCopy(one, next) && samePlace(one.box, next.box)))
      continue
    const first = played.find(
      (one) =>
        isCopy(one, next) &&
        one.full < next.low &&
        one.last < end - 100 &&
        next.low - one.last < AWAY_MS &&
        one.last - next.full < AWAY_MS &&
        next.last > one.last &&
        next.input < one.full,
    )
    if (first)
      found.push({ from: next.low, back: next.low, at: next.full, box: next.box, asked: 'no' })
  }
  return together(found)
}

/** Animations that ran twice for the same thing, also ones that never change its opacity. */
export function playedTwice(all) {
  const plays = []
  for (const frame of all)
    for (const play of frame.plays ?? []) plays.push({ ...play, at: frame.at, frame })
  const found = []
  for (const [i, play] of plays.entries()) {
    const first = plays
      .slice(0, i)
      .findLast(
        (one) =>
          one.key === play.key &&
          one.motion === play.motion &&
          play.at - one.at > 50 &&
          play.at - one.at < one.ms + REPLAY_MS &&
          samePlace(one, play),
      )
    if (!first || first.frame.top !== play.frame.top) continue
    if (all.some(({ at, reloaded }) => reloaded && at > first.at && at <= play.at)) continue
    // A click between the two plays may be what started the second one.
    const asked = play.frame.input > first.at ? 'maybe' : 'no'
    found.push({ from: play.at, back: play.at, at: play.at + play.ms, box: play, asked })
  }
  return together(found)
}

/** One finding for everything that left or played at the same moment. */
function together(found) {
  const groups = []
  for (const one of found.sort((a, b) => a.from - b.from)) {
    const group = groups.at(-1)
    if (group && one.from - group.from < 50) {
      group.boxes.push(one.box)
      group.back = Math.max(group.back, one.back)
      group.at = Math.max(group.at, one.at)
    } else groups.push({ ...one, boxes: [one.box] })
  }
  return groups
}

/** What a group of pieces says: a word whose letters are separate elements reads as the word. */
export const wordsOf = (boxes) => {
  const texts = boxes
    .toSorted((a, b) => (Math.abs(a.y - b.y) > a.h / 2 ? a.y - b.y : a.x - b.x))
    .map((box) => box.text)
    .filter(Boolean)
  if (!texts.length) return label(boxes[0])
  return `"${texts.join(texts.every((text) => text.length === 1) ? '' : ' ').slice(0, 60)}"`
}

/** A loader that came back after a gap, or one that took over from a loader somewhere else. */
export function secondLoaders(all) {
  const lives = new Map()
  const firstSeen = new Map()
  // A heading that the next state draws again is not content that arrived.
  const isRedrawn = (box) =>
    [...firstSeen.values()].some(
      (one) => one.box.text === box.text && one.box.mark === box.mark && samePlace(one.box, box),
    )
  for (const frame of all) {
    const groups = loadersIn(frame)
    for (const [id, boxes] of groups) {
      const life = lives.get(id) ?? { start: frame.at, alone: true }
      lives.set(id, life)
      Object.assign(life, { end: frame.at, place: around(boxes), look: boxes[0].name, frame })
      life.alone &&= groups.size === 1
    }
    for (const [id, box] of frame.state)
      if (!box.loader && (box.text || box.mark) && !box.hidden && shown(box, frame, 0.3))
        if (!firstSeen.has(id) && !isRedrawn(box)) firstSeen.set(id, { at: frame.at, box })
  }
  const found = []
  for (const next of lives.values()) {
    const before = [...lives.values()].find((one) => {
      const gap = next.start - one.end
      if (one === next || one.start >= next.start || gap < -HANDOVER_MS || gap > AWAY_MS)
        return false
      if (one.frame.top !== next.frame.top) return false
      if (all.some(({ reloaded, at }) => reloaded && at > one.end && at <= next.start)) return false
      const isHere = samePlace(one.place, next.place)
      if (isHere && gap < HANDOVER_MS) return false // reported as a chain
      return isHere || one.alone
    })
    if (!before) continue
    const came = [...firstSeen.values()].filter(
      ({ at }) => at > before.start + 30 && at <= next.start + 50,
    )
    const isHere = samePlace(before.place, next.place)
    if (came.some(({ box }) => overlap(box, before.place) > 0)) continue // its content did arrive
    const startInput = all.find(({ at }) => at === next.start).input
    if (startInput > before.start) continue // a second wait that the user asked for
    found.push({
      at: next.start,
      look: next.look,
      from: before.look,
      isHere,
      isSure: !came.length,
    })
  }
  return found
}

/** Empty moments: the page, or the place of a loader, showed nothing before the next state came. */
export function blanks(all) {
  const found = []
  const inkOf = (frame) => {
    let ink = 0
    for (const box of frame.state.values())
      // An endless pulse is there also at its faintest.
      if (shown(box, frame, box.loads ? -1 : 0.05) && box.w * box.h < WINDOW * frame.vw * frame.vh)
        ink += box.w * box.h
    return ink
  }
  let steady = 0
  let from
  let top
  for (const [i, frame] of all.entries()) {
    const ink = inkOf(frame)
    if (frame.reloaded || frame.covered || (from !== undefined && frame.top !== top)) {
      steady = ink
      from = undefined
    } else if (steady && ink < steady * 0.05) {
      from ??= frame.at
      top = frame.top
    } else {
      if (from !== undefined && frame.at - from >= BLANK_MS)
        found.push({ from, at: frame.at, what: 'the page', input: all[i].input })
      from = undefined
      steady = ink
    }
  }
  const ended = new Map()
  for (const frame of all) {
    if (frame.reloaded || frame.covered) ended.clear()
    const loaders = loadersIn(frame, 0.15)
    for (const [id, boxes] of loaders)
      ended.set(id, { at: frame.at, place: around(boxes), look: boxes[0].name, top: frame.top })
    for (const [id, one] of ended) {
      if (loaders.has(id)) continue
      const next = [...frame.state.values()].find(
        (box) =>
          shown(box, frame) &&
          (box.text || box.mark || box.loader) &&
          box.w * box.h < WINDOW * frame.vw * frame.vh &&
          overlap(box, one.place) > 0,
      )
      if (one.top !== frame.top) ended.delete(id)
      else if (next) {
        ended.delete(id)
        if (frame.at - one.at >= BLANK_MS && !next.loader)
          found.push({
            from: one.at,
            at: frame.at,
            what: `the place of ${one.look}`,
            input: frame.input,
          })
      }
    }
  }
  return found
    .filter((one) => one.input <= one.from)
    .map((one) => ({ ...one, asked: answers(one.input, one.from, one.at) }))
    .filter((one, i, list) => !list.slice(0, i).some((other) => Math.abs(other.at - one.at) < 200))
}

/** Words that gave way to other words before anyone could read them, such as a signed-out header. */
export function swaps(all) {
  const born = new Map()
  const found = []
  const isWords = (box) =>
    box?.text &&
    box.text.length > 2 &&
    !box.loader &&
    !box.hidden &&
    !/\d|(…|\.\.\.)$/.test(box.text)
  for (const [i, frame] of all.entries()) {
    const before = all[i - 1]
    if (!before || frame.reloaded) born.clear()
    const old = before
      ? [...before.state].filter(
          ([id, box]) =>
            isWords(box) && shown(box, before, 0.8) && frame.state.get(id)?.text !== box.text,
        )
      : []
    const came = [...frame.state].filter(
      ([id, box]) =>
        isWords(box) && shown(box, frame, 0.5) && before?.state.get(id)?.text !== box.text,
    )
    for (const [id, box] of old) {
      const next = came.find(([, one]) => one.text !== box.text && samePlace(one, box))
      const age = frame.at - (born.get(`${id} ${box.text}`) ?? frame.at)
      if (next && age < SWAP_MS && age > 0 && frame.at - frame.input > ASKED_MS)
        if (!came.some(([, one]) => one.text === box.text))
          found.push({ from: frame.at, back: frame.at, at: frame.at, box, to: next[1], age })
    }
    for (const [id, box] of frame.state)
      if (isWords(box) && shown(box, frame, 0.5)) {
        const key = `${id} ${box.text}`
        if (!born.has(key)) born.set(key, frame.at)
      }
  }
  return together(found)
}

/** The page's own colour jumped between light and dark in one frame. */
export function colourFlashes(all) {
  const found = []
  for (const [i, frame] of all.entries()) {
    const before = all[i - 1]
    if (!before || frame.reloaded || frame.light === undefined || before.light === undefined)
      continue
    if (Math.abs(frame.light - before.light) < 0.4 || frame.at - frame.input < 500) continue
    if ([...before.state.values()].some((box) => shown(box, before))) found.push(frame)
  }
  return found
}

/** A progress bar that lost ground. */
export function progressLost(all) {
  const found = []
  for (const [i, frame] of all.entries())
    for (const [id, box] of frame.state) {
      const before = all[i - 1]?.state.get(id)
      if (box.bar && before && before.w - box.w > Math.max(8, before.w * 0.1) && shown(box, frame))
        found.push({ at: frame.at, box, from: before.w, to: box.w })
    }
  return found
}
