# Savings club

The Christmas savings club at the Crown and Anchor. Members pay in through the year and get it all back, with a little interest, before Christmas. The treasurer keys payments in from the paying-in book, so they are not in date order. A withdrawal is a negative payment.

How balances work (`statement()` in `src/statement.mjs`):

- The club year is 48 weeks, starting on Monday 5 January 2026. Week 0 is 5 to 11 January, week 1 is 12 to 18 January, and so on.
- A payment made before the start counts in week 0. A payment dated after week 47 is for next year and doesn't count.
- At the end of each week, that week's payments go on the balance. Then, if the balance is above zero, the club adds 0.08% interest, rounded to the nearest penny. Interest goes on the balance and earns interest itself in later weeks.
- `statement()` gives one row per member, in name order: the balance at the end of every week (`balances`) and the total interest paid (`interest`).

The members' page on the pub's website calls `statement()` each time someone looks up their balance.

## Usage

```
npm run statement   # week 12, week 24 and payout for data/payments.json
npm run perf        # times statement() on a year of payments from the whole club
npm test
```
