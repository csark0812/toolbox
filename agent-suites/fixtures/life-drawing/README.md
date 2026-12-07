# Life drawing

Bookings and prices for the Wednesday and Saturday life drawing sessions at the Old Forge studio.

- Sessions are `morning` (£9.00), `evening` (£11.00) and `long pose` (£16.00).
- Members (their subscription is paid up to at least the session date) get £2.00 off. Students and over-65s with a concession get another £1.50 off.
- The drop-in price on the posters is a non-member's evening session.

The booking website imports `sessionFee` from `life-drawing/pricing`, and the membership secretary's spreadsheet imports `isMember` and `DROP_IN` from `life-drawing/members`. Both use the package's `exports`, so those two entry points have to keep giving them those names.

The reports in `npm run report` are listed in `config/reports.json`: each names the module in `src/` and the function that works out its figure for one booking.

## Usage

```
npm run card              # the price card for the studio door
npm run report            # this month's reports from data/bookings.json
npm run summary -- Name   # one person's bookings and what they paid
npm run takings           # takings by session, for the bank
npm test
```

See `docs/PRICES.md` for working out a price in other scripts.
