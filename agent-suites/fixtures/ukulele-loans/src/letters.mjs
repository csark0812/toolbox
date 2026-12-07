// Fills in reminder letters from the template.
import { readFileSync } from 'node:fs'
import * as loans from './loans.mjs'

const template = readFileSync(new URL('../templates/reminder.txt', import.meta.url), 'utf8')
const fields = JSON.parse(
  readFileSync(new URL('../config/letter-fields.json', import.meta.url), 'utf8'),
)

/** The letter for one loan. Each placeholder takes its value from the function named in config. */
export function letter(loan, today) {
  let text = template
  for (const field of fields) {
    let value = field.fn ? loans[field.fn](loan, today) : loan[field.from]
    if (field.money) value = loans.pounds(value)
    text = text.replaceAll(`{{${field.placeholder}}}`, String(value))
  }
  return text
}
