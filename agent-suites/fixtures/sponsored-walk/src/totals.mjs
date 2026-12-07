// Money raised on the sponsored walk. See README.md for the rules.
export const GIFT_AID = 0.25

/** A pledge as typed on the form: `{ perMile, pence }`. */
export function parsePledge(text) {
  const perMile = text.endsWith('/mile')
  const amount = text.replace('/mile', '').replace('£', '')
  return { perMile, pence: Math.round(Number.parseFloat(amount) * 100) }
}

/** What one pledge raises for a walker who walked `miles`, before Gift Aid. */
export function pledged(pledge, miles) {
  const { perMile, pence } = parsePledge(pledge.pledge)
  return perMile ? Math.round(pence * miles) : pence
}

export const pounds = (pence) => `£${(pence / 100).toFixed(2)}`

/** One row per walker: pledged, Gift Aid and total, most raised first. */
export function walkerTotals(walkers, pledges) {
  const rows = walkers.map(({ walker, miles }) => {
    let raised = 0
    let giftAid = 0
    for (const pledge of pledges.filter((row) => row.walker === walker)) {
      const amount = pledged(pledge, miles)
      raised += amount
      if (pledge.giftAid === 'yes') giftAid += Math.round(amount * GIFT_AID)
    }
    return { walker, miles, raised, giftAid, total: pounds(raised + giftAid) }
  })
  return rows.sort((a, b) => (a.total < b.total ? 1 : a.total > b.total ? -1 : 0))
}

/** Rows of a simple CSV with a header line, as objects. */
export function readCsv(text) {
  const [header, ...lines] = text.trim().split('\n')
  const keys = header.split(',')
  return lines.map((line) => Object.fromEntries(line.split(',').map((v, i) => [keys[i], v])))
}
