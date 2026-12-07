# Carol singers

Every December the Bramley Lane carol singers go round the streets with collecting tins. The money is shared between this year's charities in the proportions agreed at the autumn meeting (`config/charities.json`).

How the money is shared (`shareOut()` in `src/shares.mjs`):

- The pot is this year's collections (`data/collections.json`) plus whatever was carried over from last year.
- Each charity gets its share of the pot, rounded down to the penny.
- The pennies left over are carried over to next year, not paid out.

At the end of the season `npm run archive` writes `data/archive/<year>.json`. Next year's pot reads last year's file for the amount carried over, and the parish magazine's "where your money went" page is built from these files, so their layout (`year`, `pot`, `shares`, `carried`) stays as it is.

## Usage

```
npm run collection   # the collection sheet: each night's takings and each charity's share
npm run receipts     # a receipt for each charity
npm run bank         # the paying-in summary for the bank
npm run archive      # this year's archive file (add --dry-run to print it instead)
npm test
```

See `docs/TREASURER.md` for working out shares in other scripts.
