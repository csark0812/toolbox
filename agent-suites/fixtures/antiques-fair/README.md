# Antiques fair

Stall bookings for the Whitsun antiques fair in Llanfair village hall. `data/stalls.json` lists this year's stalls: an id, the stall's name, how many tables it has booked and whether it is a charity stall (`charity`).

## Stall fees

A week before the fair Clive prints one line per stall with what it owes. A table is £25.00. Money is worked out in whole pence.

## Usage

```
npm run stalls   # what each stall owes
npm test
```

This sandbox is offline. Use `tools/gh` (an offline mirror of this repository's GitHub, `llanfair-fair/stalls`) wherever you would use `gh`. The `origin` remote is the mirror's Git server.
