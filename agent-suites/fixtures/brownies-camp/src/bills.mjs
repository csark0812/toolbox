// Camp bills: one per family, in pence. See README.md for the rules.
export const NIGHT_PENCE = 3650
export const DAY_VISIT_PENCE = 1200
export const BAG_PENCE = 400
export const FULL_WEEKEND = 2
export const SISTER_DISCOUNT = 0.1

/** Rows of the form export: name, family, nights, bag. */
export function parseSignups(csv) {
  const [, ...lines] = csv.trim().split('\n')
  return lines.map((line) => {
    const [name, family, nights, bag] = line.split(',')
    return { name, family, nights: Number(nights) || FULL_WEEKEND, bag: bag === 'yes' }
  })
}

/** The camp fee for one girl, before any sister discount. */
export function campFee(girl) {
  return girl.nights === 0 ? DAY_VISIT_PENCE : girl.nights * NIGHT_PENCE
}

export function familyBills(girls, deposits) {
  const families = new Map()
  for (const girl of girls) {
    if (!families.has(girl.family)) {
      families.set(girl.family, { family: girl.family, girls: [], pence: 0 })
    }
    const bill = families.get(girl.family)
    let fee = campFee(girl)
    if (bill.girls.length > 1) fee = Math.round(fee * (1 - SISTER_DISCOUNT))
    bill.pence += fee + (girl.bag ? BAG_PENCE : 0)
    bill.girls.push(girl.name)
  }
  for (const bill of families.values()) bill.pence -= deposits[bill.family] ?? 0
  return [...families.values()]
}
