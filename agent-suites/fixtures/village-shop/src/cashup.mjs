// Pence from a till amount like "3.20" or "-4.00".
export const pence = (amount) => Math.round(Number(amount) * 100)

export const pounds = (p) => `${p < 0 ? '-' : ''}£${(Math.abs(p) / 100).toFixed(2)}`

export function parseTill(text) {
  const [header, ...lines] = text.trim().split('\n')
  const keys = header.split(',')
  return lines.map((line) =>
    Object.fromEntries(line.split(',').map((value, i) => [keys[i], value])),
  )
}

// The cash that should be in the drawer at the end of a day: the float, plus cash taken, less
// cash refunds, paid-outs and cashback handed over on card payments.
export function expectedCash(rows, floatPence) {
  let cash = floatPence
  for (const row of rows) {
    const amount = pence(row.amount)
    if (row.type === 'sale' && row.method === 'cash') cash += amount
    if (row.type === 'refund' && row.method === 'cash') cash -= amount
    if (row.type === 'paid-out' && row.method === 'cash') cash += amount
    if (row.cashback) cash -= pence(row.cashback)
  }
  return cash
}

export function cashUp(rows, counts) {
  return counts.map((count) => {
    const day = rows.filter((row) => row.time.startsWith(count.date))
    const expected = expectedCash(day, pence(count.float))
    const counted = pence(count.counted)
    return { date: count.date, expected, counted, difference: counted - expected }
  })
}
