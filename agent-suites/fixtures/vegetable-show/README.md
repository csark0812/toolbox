# Vegetable show prizes

Prize money for the St Keverne Horticultural Society summer show.

## Prize money

| Place | Open classes | Junior classes |
| ----- | ------------ | -------------- |
| 1st   | £3.00        | £1.50          |
| 2nd   | £2.00        | £1.00          |
| 3rd   | £1.00        | £0.50          |

Junior classes (under 14s) pay half the open prize. Highly commended (`HC`) and commended (`C`) cards carry no money.

When two exhibits cannot be separated, the place is written with an equals sign (`=2`, `=3`) and each of the tied exhibits gets the full prize for that place.

An exhibitor may enter up to two exhibits in any class, and each exhibit is placed on its own merits.

## Data

- `data/classes.csv`: the schedule, one row per class, with its section (open or junior).
- `data/results.csv`: one row per exhibit from the steward's results sheets: entry number, class, exhibitor and place (blank if unplaced).

## Usage

```
npm run prizes
npm test
```

`npm run prizes` prints what each exhibitor is owed and the total the treasurer draws in cash for the prize envelopes.
