// Weights are kept as they are read off the scales: pounds, a hyphen and ounces ("12-04" is
// 12 lb 4 oz). "DNW" means the angler fished but did not weigh in.
export const DNW = 'DNW'

// Ounces in a weight, or null for DNW.
export function ounces(weight) {
  if (weight === DNW) return null
  const match = /^(\d+)-(\d{1,2})$/.exec(weight)
  if (!match || Number(match[2]) > 15) throw new RangeError(`Not a weight: ${weight}`)
  return Number(match[1]) * 16 + Number(match[2])
}

export const formatOunces = (oz) =>
  oz === null ? 'DNW' : `${Math.floor(oz / 16)}lb ${String(oz % 16).padStart(2, '0')}oz`
