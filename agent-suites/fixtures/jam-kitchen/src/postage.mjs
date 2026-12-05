// Parcel postage by weight. Prices in pence.
export const POSTAGE_BANDS = [
  { upTo: 1000, pence: 345 },
  { upTo: 2000, pence: 495 },
  { upTo: 5000, pence: 695 },
  { upTo: 10000, pence: 899 },
  { upTo: 20000, pence: 1499 },
]

// The post office scale rounds up to the next 100 g, and bands go by the rounded weight.
const roundUp = (grams) => Math.ceil(grams / 100) * 100

/** Postage for one parcel of `grams`. */
export function postageFor(grams) {
  const weight = roundUp(grams)
  const band = POSTAGE_BANDS.find((b) => weight <= b.upTo)
  if (!band) throw new Error(`Too heavy to post: ${grams} g`)
  return band.pence
}

/** Dispatch step: postage for every box packed for the order. */
export function postageStep(order, parcel) {
  return { ...parcel, postage: parcel.boxes.reduce((sum, box) => sum + postageFor(box.grams), 0) }
}
