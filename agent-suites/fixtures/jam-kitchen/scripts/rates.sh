#!/bin/sh
# The postage card pinned up by the packing table: what a parcel costs at each weight.
set -e
cd "$(dirname "$0")/.."
node --input-type=module -e "
const { postageFor, POSTAGE_BANDS } = await import('./src/postage.mjs')
for (const grams of [500, 950, 1901, 2001, 4999, 9950, 19000]) {
  console.log(String(grams).padStart(6) + ' g  £' + (postageFor(grams) / 100).toFixed(2))
}
console.log('Heaviest parcel: ' + POSTAGE_BANDS.at(-1).upTo / 1000 + ' kg')
"
