import { appendFileSync, readFileSync } from 'node:fs'

export const LEDGER = new URL('../data/ledger.csv', import.meta.url)

// One CSV line into fields; a field in double quotes may contain commas.
export function splitCsvLine(line) {
  const fields = []
  let field = ''
  let quoted = false
  for (const char of line) {
    if (char === '"') quoted = !quoted
    else if (char === ',' && !quoted) {
      fields.push(field)
      field = ''
    } else field += char
  }
  fields.push(field)
  return fields
}

const csvField = (text) => (/[",]/.test(text) ? `"${text.replaceAll('"', '')}"` : text)

// An amount as the treasurer writes it (`85.00`, `£85`, `4.5`, `-£1,000.00`) in pence.
export function parseAmount(text) {
  const pence = Math.round(Number(text.replace(/[£,\s]/g, '')) * 100)
  if (!Number.isInteger(pence)) throw new RangeError(`not an amount: ${text}`)
  return pence
}

// Every ledger entry: charges are positive, payments negative, amounts in pence.
export function readLedger(file = LEDGER) {
  const [, ...lines] = readFileSync(file, 'utf8').trim().split('\n')
  return lines.map((line) => {
    const [date, member, item, amount] = splitCsvLine(line)
    return { date, member, item, pence: parseAmount(amount) }
  })
}

export function addEntry({ date, member, item, pence }, file = LEDGER) {
  const amount = (pence / 100).toFixed(2)
  appendFileSync(file, `${[date, member, item, amount].map(csvField).join(',')}\n`)
}

export const pounds = (pence) => `${pence < 0 ? '-' : ''}£${(Math.abs(pence) / 100).toFixed(2)}`

export function balances(entries) {
  const totals = new Map()
  for (const entry of entries)
    totals.set(entry.member, (totals.get(entry.member) ?? 0) + entry.pence)
  return totals
}
