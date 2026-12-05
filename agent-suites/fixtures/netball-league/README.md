# Netball league

The table for the Ashby & District Netball League, Division 2. The fixtures secretary keeps the results in a shared spreadsheet and exports it to `data/results.csv` after each Tuesday's matches.

How the table works:

- A win is 3 points, a draw 1, a loss 0.
- Teams level on points are split by goal difference, then by goals scored, then by name.
- A postponed match stays in the sheet with a score of `0-0` and the status `postponed` until it is replayed. It doesn't count for anything, but both teams are still listed.

## Usage

```
npm run table
npm test
```
