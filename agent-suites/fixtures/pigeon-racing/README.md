# Pigeon racing

Race results for the Brighouse and District Flying Club. Birds are taken by transporter to the race point and liberated together; each member's clock records when their birds get home.

## How a race is won

The winner is the bird with the highest velocity, in yards per minute: the distance from the race point to its loft divided by its time on the wing. Distances are measured by the federation for each loft and written in miles and yards as `miles.yards`, so `162.0310` is 162 miles 310 yards and `161.1650` is 161 miles 1650 yards (there are 1760 yards in a mile).

Every clock is checked against the master clock when it is opened after the race. If a clock gained, the gain is taken off the time of every bird it timed; if it lost, the loss is added back.

Prize money goes to the first four birds: £40, £25, £15 and £10.

## Data

- `data/lofts.json`: each member's loft and its distance from the race point.
- `data/races/`: one file for each race, with the liberation time, the clock variations and every bird clocked.

## Usage

```
npm run result              # the latest race
npm run result -- <race>    # one race, for example 2026-07-11-bude
npm test
```
