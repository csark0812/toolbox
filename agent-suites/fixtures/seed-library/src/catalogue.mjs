// One line per seed in the catalogue, sorted by crop and then variety.
export function catalogueLines(seeds) {
  return [...seeds]
    .sort((a, b) => a.crop.localeCompare(b.crop) || a.variety.localeCompare(b.variety))
    .map(
      (seed) =>
        `${seed.id}  ${seed.crop.padEnd(13)} ${seed.variety.padEnd(20)} ${String(seed.packets).padStart(2)} left  sow ${seed.sow}`,
    )
}
