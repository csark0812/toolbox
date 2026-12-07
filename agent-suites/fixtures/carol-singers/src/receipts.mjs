// Receipts for each charity, to go out with the cheques.
import { pounds, shareOut } from './shares.mjs'

export function receipts(potPence, charities, year) {
  const result = shareOut(potPence, charities)
  const lines = result[0].map(
    (share) =>
      `Received with thanks from the Bramley Lane carol singers, ${year}: ${pounds(share.pence)}\n  for ${share.charity}`,
  )
  lines.push(`(${pounds(result[1])} carried over to next year)`)
  return lines.join('\n\n')
}
