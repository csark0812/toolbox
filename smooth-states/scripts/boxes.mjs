// What a filmed element's box says: is it on screen, and does it lie where another one lay.
export const inView = (box, frame) => box.y < frame.top + frame.vh && box.y + box.h > frame.top
export const shown = (box, frame, opacity = 0.15) => box && box.o > opacity && inView(box, frame)
export const label = (box) => `${box.name}${box.text ? ` "${box.text}"` : ''}`

export const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
/** The smaller of the two lies mostly on the other. */
export const samePlace = (a, b) => overlap(a, b) > 0.3 * Math.min(a.w * a.h, b.w * b.h)

/** The box around everything in a list, or null. */
export const around = (boxes) => {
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
export const loadersIn = (frame, opacity = 0.3) => {
  const groups = new Map()
  for (const box of frame.state.values())
    if (box.loader && shown(box, frame, opacity))
      groups.set(box.loader, [...(groups.get(box.loader) ?? []), box])
  return groups
}
