# Firewood orders

Orders for Coed Rheidol's seasoned firewood, delivered by van around north Ceredigion. `data/orders.csv` is this week's orders, exported from the order form: an id, the customer's name, their postcode, how many cubic metres they want (`qty_m3`, in half metres), the wood and how they are paying.

## Prices and paying

- Hardwood is £95.00 a cubic metre and softwood £70.00.
- Customers pay when they order, by card on the website (`paid` is `card`), or in cash when the wood arrives (`paid` is `cod`). Dewi collects cash only from cash-on-delivery orders: a card order is already paid, and the customer must never be asked for money again.
- Money is worked out in whole pence.

## Deliveries

Every order this week is delivered this week. A delivery round is at most 8 drops, which is as many as the van can do in a day.

## Usage

```
npm run orders   # this week's orders and prices
npm test
```
