export function pounds(pence) {
  return `£${(pence / 100).toFixed(2)}`
}
