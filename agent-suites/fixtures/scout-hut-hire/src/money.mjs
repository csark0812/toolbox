/** Whole pence as pounds, for example 8700 → £87.00. */
export function pounds(pence) {
  const whole = Math.floor(pence / 100)
  const rest = String(pence % 100).padStart(2, '0')
  return `£${whole}.${rest}`
}
