# Brownies camp

Camp bills for the 1st Ashby Brownies summer camp at Hollins Wood (Friday to Sunday). Parents fill in the online form and the leaders export it to `data/signups.csv`. Deposits taken at booking are in `data/deposits.json` (pence, by family).

How a bill is worked out:

- Camp is £36.50 a night. The full weekend is 2 nights. The form leaves the nights column blank unless the parent changes it, and blank means the full weekend.
- Some girls come for the Saturday only, as day visitors (`0` nights). A day visit is £12.00.
- Sisters: the first girl in a family on the list pays in full. Each sister after her gets 10% off her camp fee (nights or day visit), rounded to the nearest penny. Sleeping bag hire is never discounted.
- Sleeping bag hire is £4.00 for the weekend when the parent ticks it (`yes`).
- Each family paid one £20 deposit when they booked. It comes off the family's bill once.

## Usage

```
npm run bills   # one line per family: what is still to pay
npm test
```
