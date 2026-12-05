// The walks programme in date order, with walks on the same day in the order they were added.
export const inDateOrder = (walks) =>
  walks
    .map((walk, index) => ({ walk, index }))
    .sort((a, b) => a.walk.date.localeCompare(b.walk.date) || a.index - b.index)
    .map(({ walk }) => walk)

export const programmeLine = (walk) =>
  `${walk.date}  ${walk.name} (${walk.distance}, ${walk.ascent}), led by ${walk.leader}`
