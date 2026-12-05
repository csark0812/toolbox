# How to

## Work out what an order costs

```js
import { orderTotal, charged } from '../src/orders.mjs'

const goods = orderTotal(order, prices) // the goods only, at these prices
const bill = charged(order, prices) // what the member pays, delivery included
```

Quantities can be fractions for loose goods (`7.5` for 750 ml of washing-up liquid at the refill station). Each line is rounded to the nearest penny before it is added up.

## Close a week

Run `npm run friday -- 2026-W48`. It prints the packing sheet and the wholesale figure. After the week is paid for, the treasurer stores each order's goods figure on it as `orderTotal`, so statements keep showing what members were charged when prices change.

## Add a column to the weekly sheet

Add an entry to `config/weekly-columns.json`. `header` is the column heading the accountant's spreadsheet looks for. Either `field` (copied from the order) or `fn` (the name of a function in `src/orders.mjs`, called with the order and the prices).
