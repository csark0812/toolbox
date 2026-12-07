# Working out a price

```js
import { sessionFee } from './src/members.mjs'
import { pounds } from './src/fees.mjs'

const person = { paidUntil: '2027-03-31', concession: true }
console.log(pounds(sessionFee(person, 'evening', '2026-12-02'))) // £7.50
```

Prices live in `RATES` in `src/fees.mjs`; the discounts are `MEMBER_DISCOUNT` and `CONCESSION_DISCOUNT`.
