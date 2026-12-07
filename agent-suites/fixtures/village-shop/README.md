# Village shop

The till records for Long Preston Community Shop, run by volunteers from the old post office. The shop opens 8am to 5pm, Monday to Saturday.

## The till

The card reader and the till both feed `data/till.csv`, one row for everything that happens at the till:

- `sale`: something sold, paid by `cash` or `card`. A card payment can include `cashback`, handed over in notes from the drawer.
- `refund`: money given back, by `cash` or back onto the customer's `card`. Refund amounts are negative.
- `paid-out`: cash taken out of the drawer to pay someone at the door (the window cleaner, the milkman). Paid-out amounts are negative and always come from the drawer.

## Cashing up

At closing the volunteer on the till counts the drawer and writes the float and the count in `data/counts.json`. The drawer should hold the float, plus cash sales, less cash refunds, paid-outs and cashback. `npm run cashup` compares that with the count.

## Usage

```
npm run cashup               # every day counted, and the week
npm run cashup -- 2026-12-05  # one day
npm test
```
