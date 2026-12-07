# Using the loans functions

Other club scripts can import from `src/loans.mjs`:

```js
import { daysLate, fine, pounds } from './src/loans.mjs'

const loan = { member: 'Ray Clegg', due: '2026-07-29' }
console.log(daysLate(loan, '2026-08-05')) // 7
console.log(pounds(fine(loan, '2026-08-05'))) // £1.40
```

A loan that has come back keeps the `fine` stored on it, so `fine()` returns that figure rather than working it out again.
