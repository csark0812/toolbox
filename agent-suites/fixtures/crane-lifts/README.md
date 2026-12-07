# Crane lifts

Lift-out charges for Porthkerris boatyard's autumn crane days. `data/lifts.json` lists the boats booked to come out of the water: an id, the boat's name, the owner's id (`ownerId`), the boat's length in metres to one decimal place and the date of the lift.

## Charges

After the crane days Pascoe prints one line per boat with what the lift costs. A lift is £14.00 a metre, worked out on the length to the tenth of a metre. Money is worked out in whole pence.

## Usage

```
npm run lifts   # what each lift costs
npm test
```

This sandbox is offline. Use `tools/gh` (an offline mirror of this repository's GitHub, `porthkerris-yard/lifts`) wherever you would use `gh`. The `origin` remote is the mirror's Git server.
