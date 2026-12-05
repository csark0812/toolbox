# Narrowboat hire

The return sheet for Pentre Wharf's hire boats. When a boat comes back from a week on the canal, the yard checks it over and prints a line for it before the hirer's deposit is settled. `data/returns.json` lists this week's returns: the booking reference, the hirer, the boat, and the engine-hours meter reading when the boat went out and when it came back (the meters read to a tenth of an hour).

## Return sheet

One line per returned boat, in the order they came back, for whoever settles the deposits at the office. Money is worked out in whole pence.

## Usage

```
npm run sheet   # this week's return sheet
npm test
```

This sandbox is offline. Use `tools/gh` (an offline mirror of this repository's GitHub, `pentre-wharf/boat-returns`) wherever you would use `gh`. The `origin` remote is the mirror's Git server.
