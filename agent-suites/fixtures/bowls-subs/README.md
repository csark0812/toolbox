# Bowls club subs

The members' ledger for Coverack Bowls Club: subs, match fees, raffle tickets, bar tabs and the payments against them.

## The ledger

`data/ledger.csv` has one line per charge or payment: the date (YYYY-MM-DD), the member, what it was for, and the amount in pounds. Charges are positive and payments negative. Amounts have been typed in over the years as `85.00`, `85`, `£85` or `4.5`; anything with a comma in it is in double quotes.

## Usage

```
npm run balance                              # who owes what
npm run statement -- "Jean Tregear"          # one member's statement
npm run pay -- "Jean Tregear" 20 2026-09-12  # record a payment (the date defaults to today)
npm run import-bank -- <bank export.csv>     # add the BOWLS SUBS credits from the bank's export
npm test
```

The bank's export is a CSV with the columns `Date,Description,Amount`, dates written DD/MM/YYYY.
