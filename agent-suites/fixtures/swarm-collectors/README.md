# Swarm collectors

In May and June the county beekeepers' association gets calls from people with a swarm of bees in their garden. A volunteer collector goes out and takes the swarm away. The swarm line's page assigns each report to a collector as soon as it comes in.

How reports are assigned (`assignSwarms()` in `src/assign.mjs`):

- Reports are handled in the order they came in.
- Each report goes to the nearest collector, measured in a straight line over the earth (the haversine distance, in km, with an earth radius of 6371 km).
- A collector only goes as far as their `range` (km), and only takes up to `perDay` swarms on any one day. A collector who is out of range or full is passed over for the next nearest.
- If two collectors are exactly the same distance away, the one listed first in the collectors list gets it.
- A report nobody can take is `unassigned`, and the swarm line phones round.
- The result gives, for each report, the collector's id (or `unassigned`) and the distance in km, rounded to one decimal place.

## Usage

```
npm run assign   # this weekend's reports from data/
npm run perf     # times assignSwarms() on a whole season of reports
npm test
```
