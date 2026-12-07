// A whole season of swarm reports and the county's collectors, generated the same way every time.
export function makeSeason() {
  let seed = 20260520
  const next = () => (seed = (seed * 48271) % 2147483647)
  const spot = () => ({ lat: 52.6 + (next() % 6000) / 10000, lon: -2.4 + (next() % 9000) / 10000 })
  const collectors = []
  for (let i = 0; i < 300; i++) {
    // Now and then two collectors live at the same address.
    const home = i > 0 && next() % 10 === 0 ? collectors[i - 1] : spot()
    collectors.push({
      id: `C${101 + i}`,
      lat: home.lat,
      lon: home.lon,
      range: 2 + (next() % 9),
      perDay: 1 + (next() % 2),
    })
  }
  const reports = Array.from({ length: 4000 }, (_, i) => ({
    id: `S${5001 + i}`,
    ...spot(),
    day: `2026-06-${String(1 + (next() % 20)).padStart(2, '0')}`,
  }))
  return { reports, collectors }
}
