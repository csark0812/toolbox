# Car boot sale

Pitch fees for the Ashby Rotary car boot sale on Sunday 17 May 2026, on the cricket field. Sellers book on the paper form or online, and the bookings sheet is exported to `data/bookings.csv`. Dates in the sheet are day/month/year, the way the form asks for them.

How a pitch fee works (`pitchFee()` in `src/fees.mjs`):

- A car pitch is £10.00 and a van pitch is £14.00. A trailer takes the space next door and adds £4.00.
- Early bird: anyone who booked at least 14 days before the sale (so on or before Sunday 3 May) gets £3.00 off.
- Charity stalls pay half, worked out after any early-bird discount.
- It makes no difference whether someone paid cash or online.

## Usage

```
npm run fees   # the fee for every pitch, and the total, for the gate list
npm test
```
