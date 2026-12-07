// Shares the pot between the charities. See README.md for the rules.

/** Each charity's share, rounded down to the penny, and the pennies left over: `[shares, leftover]`. */
export function shareOut(potPence, charities) {
  const totalWeight = charities.reduce((sum, charity) => sum + charity.weight, 0)
  const shares = charities.map((charity) => ({
    charity: charity.name,
    pence: Math.floor((potPence * charity.weight) / totalWeight),
  }))
  const paid = shares.reduce((sum, share) => sum + share.pence, 0)
  return [shares, potPence - paid]
}

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
