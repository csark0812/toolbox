// Packing jars into boxes. Weights in grams.
export const JAR_GRAMS = { '227g': 390, '340g': 560 }
export const BOXES = [
  { name: 'small', jars: 4, grams: 180 },
  { name: 'medium', jars: 8, grams: 260 },
  { name: 'large', jars: 12, grams: 340 },
]

// How many boxes of `size` it takes to hold `jars`.
const roundUp = (jars, size) => Math.ceil(jars / size)

/** The boxes for a number of jars: the smallest box that takes them, or as many large ones as needed. */
export function boxesFor(jars) {
  const box = BOXES.find((b) => jars <= b.jars)
  if (box) return [box]
  const large = BOXES.at(-1)
  return Array.from({ length: roundUp(jars, large.jars) }, () => large)
}

/** Dispatch step: the boxes for the order, each with its packed weight, jars spread evenly. */
export function packingStep(order, parcel) {
  const jars = order.items.flatMap((item) => Array(item.qty).fill(JAR_GRAMS[item.size]))
  const boxes = boxesFor(jars.length).map((box) => ({ name: box.name, grams: box.grams }))
  jars.forEach((grams, i) => {
    boxes[i % boxes.length].grams += grams
  })
  return { ...parcel, boxes }
}
