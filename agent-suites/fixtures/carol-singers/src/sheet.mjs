// The collection sheet.
import { pounds, shareOut } from './shares.mjs'

function shareLines(shares, leftover) {
  return [
    ...shares.map((share) => `  ${share.charity.padEnd(30)}${pounds(share.pence).padStart(10)}`),
    `  ${'Carried to next year'.padEnd(30)}${pounds(leftover).padStart(10)}`,
  ]
}

export function sheet(collections, carried, charities) {
  const collected = collections.reduce((sum, night) => sum + night.pence, 0)
  return [
    ...collections.map(
      (night) => `${night.night}  ${night.streets.padEnd(28)}${pounds(night.pence).padStart(10)}`,
    ),
    `${'Collected'.padEnd(40)}${pounds(collected).padStart(10)}`,
    `${'Carried from last year'.padEnd(40)}${pounds(carried).padStart(10)}`,
    'Shares:',
    ...shareLines(...shareOut(collected + carried, charities)),
  ].join('\n')
}
