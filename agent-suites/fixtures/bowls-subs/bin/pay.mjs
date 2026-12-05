import { addEntry, parseAmount, pounds } from '../src/ledger.mjs'

// npm run pay -- "<member>" <amount> [YYYY-MM-DD]
const [member, amount, date = new Date().toISOString().slice(0, 10)] = process.argv.slice(2)
if (!member || !amount) {
  console.error('Usage: npm run pay -- "<member>" <amount> [YYYY-MM-DD]')
  process.exit(2)
}
const pence = -Math.abs(parseAmount(amount))
addEntry({ date, member, item: 'Payment', pence })
console.log(`Recorded ${pounds(-pence)} from ${member} on ${date}`)
