import { placesLeft } from '../src/nights.mjs'
import { loadStore } from '../src/store.mjs'

for (const night of loadStore().nights)
  console.log(
    `${night.date}: ${night.cancelled ? 'cancelled' : `${placesLeft(night)} places left, ${night.waiting.length} waiting`}`,
  )
