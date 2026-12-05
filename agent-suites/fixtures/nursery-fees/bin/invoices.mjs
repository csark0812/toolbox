import { loadNursery } from '../src/data.mjs'
import { invoiceLine } from '../src/invoice.mjs'

const month = process.argv[2]
if (!/^\d{4}-\d{2}$/.test(month ?? '')) {
  console.error('Usage: npm run invoices -- YYYY-MM')
  process.exit(1)
}
const nursery = loadNursery()
for (const child of nursery.children) console.log(invoiceLine(child, month, nursery))
