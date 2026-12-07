# Cricket teas

The teas rota for Hollins Green Cricket Club's Saturday first team. At every home match one family does the teas; away matches have no teas.

How the rota works (`teasRota()` in `src/rota.mjs`):

- Families take turns in the order they are listed in `data/families.json`. The fixtures are in `data/fixtures.json`, in date order.
- Only home matches use up a turn.
- If it is a family's turn but they have said they can't do that date (`cannot`), the next family in the list who can do it steps in. The family that was skipped keeps its place: it does the next home match it can do. The family that stepped in has had its turn and goes to the back of the queue.

## Usage

```
npm run rota   # the season's teas rota and how many teas each family has
npm test
```
