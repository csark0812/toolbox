// Results for the Ashby Harriers 10k fun run. See README.md for how times and categories work.
export const RACE_DAY = '2026-10-11'
export const GUN_TIME = '09:30:00'
/** Each wave's start (gun) time. */
export const WAVES = { A: '09:30:00', B: '09:40:00' }
export const CATEGORIES = [
  { name: 'V60', from: 60 },
  { name: 'V50', from: 50 },
  { name: 'V40', from: 40 },
  { name: 'Senior', from: 0 },
]

const seconds = (clock) => {
  const [h, m, s] = clock.split(':').map(Number)
  return h * 3600 + m * 60 + s
}

/** Rows of the timing export: bib, name, wave, dob, startMat, finish. */
export function parseRunners(csv) {
  const [, ...lines] = csv.trim().split('\n')
  return lines.map((line) => {
    const [bib, name, wave, dob, startMat, finish] = line.split(',')
    return { bib: Number(bib), name, wave, dob, startMat, finish }
  })
}

/** Time from crossing the start mat to crossing the finish, in seconds. */
export function netSeconds(runner) {
  const start = runner.startMat || GUN_TIME
  return seconds(runner.finish) - seconds(start)
}

export function ageOnRaceDay(dob) {
  return Number(RACE_DAY.slice(0, 4)) - Number(dob.slice(0, 4))
}

export function category(dob) {
  const age = ageOnRaceDay(dob)
  return CATEGORIES.find((cat) => age >= cat.from).name
}

export function formatTime(total) {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function results(runners) {
  return runners
    .filter((runner) => runner.finish)
    .map((runner) => ({ ...runner, net: netSeconds(runner), category: category(runner.dob) }))
    .sort((a, b) => a.net - b.net || a.bib - b.bib)
}
