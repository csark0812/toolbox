# Bread club

Weekly bread subscriptions for Hafod Bakery. Subscribers pay for a quarter (thirteen Saturdays) at a time, and the van brings their loaf every Saturday morning. `data/customers.json` lists the subscribers and `data/subscriptions.json` their subscriptions: the loaf, the price per Saturday they paid for this quarter (`pricePence`), the first and last Saturday of the quarter, the Saturdays they have paused and the credit they have built up.

The account page talks to `src/api.mjs`. A request carries the signed-in subscriber (`customerId`) and the day it arrived (`today`, the bakery's date as `YYYY-MM-DD`).

## Rules

- Subscribers see and change only their own subscription. Anything else is answered 404, as if it did not exist.
- Credit is kept in whole pence and comes off the next quarter's bill.

## Usage

```
npm test
```
