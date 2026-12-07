# Working out shares

```js
import { pounds, shareOut } from './src/shares.mjs'

const charities = [
  { name: 'Food bank', weight: 2 },
  { name: 'Hospice', weight: 1 },
]
const [shares, leftover] = shareOut(1000, charities)
// shares: [{ charity: 'Food bank', pence: 666 }, { charity: 'Hospice', pence: 333 }]
console.log(pounds(leftover)) // £0.01 carried over
```
