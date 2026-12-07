# Sponsored walk

Money raised by the youth club's sponsored walk along the canal towpath. Each walker brings back a sponsor form, and the forms are typed into `data/pledges.csv`. How far each walker got is in `data/walkers.csv`.

How the totals work (`walkerTotals()` in `src/totals.mjs`):

- A pledge is either a fixed amount (`£10`, `£2.50`) or so much a mile (`£1/mile`, `50p/mile`). A per-mile pledge is multiplied by the miles the walker actually walked.
- Gift Aid: where the sponsor ticked the Gift Aid box (`giftAid` is `yes`), the club claims another 25% of that pledge from HMRC, rounded to the nearest penny. It is claimed once per pledge.
- Walkers are listed with the most raised (pledges plus Gift Aid) first. The first one gets the club's fundraiser shield.

## Usage

```
npm run totals   # money raised by each walker, for the noticeboard
npm test
```
