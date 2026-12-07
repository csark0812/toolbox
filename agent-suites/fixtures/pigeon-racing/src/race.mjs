// A loft's distance from the race point, in yards.
export const distanceYards = (distance) => Math.round(parseFloat(distance) * 1760)

const seconds = (time) => {
  const [h, m, s] = time.split(':').map(Number)
  return h * 3600 + m * 60 + s
}

// Minutes on the wing: from liberation to the bird's clocked time, after taking off what the
// member's clock gained (or adding back what it lost).
export function flyingMinutes(liberated, clocked, variationSeconds) {
  return (seconds(clocked) - variationSeconds - seconds(liberated.slice(11))) / 60
}

// Every bird with its velocity in yards per minute, fastest first, and the prize for its place.
export function raceResult(race, lofts) {
  const distance = new Map(lofts.map((loft) => [loft.member, distanceYards(loft.distance)]))
  const rows = race.birds.map((bird) => {
    const minutes = flyingMinutes(
      race.liberated,
      bird.clocked,
      race.clockVariationSeconds[bird.member] ?? 0,
    )
    return {
      ...bird,
      yards: distance.get(bird.member),
      velocity: distance.get(bird.member) / minutes,
    }
  })
  rows.sort((a, b) => b.velocity - a.velocity)
  return rows.map((row, i) => ({ ...row, place: i + 1, prizePence: race.prizesPence[i] ?? 0 }))
}

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`
