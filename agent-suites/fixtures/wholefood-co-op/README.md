# Wholefood co-op

Orders for the Brook Street wholefood co-op. Members order through the week, the packers make up the boxes on Friday, and some boxes go out on the van.

- `src/orders.mjs`: what an order's goods cost, the delivery charge (£2.50, free on goods of £30 or more) and what the member is charged.
- `src/summary.mjs`: the week's goods and delivery totals.
- `bin/co-op.mjs`: the weekly sheet and member statements.
- `scripts/friday.sh`: the Friday close.
- `docs/HOWTO.md`: notes for the volunteers who run the till.

Two things outside this repository read our files, so their shape must not change:

- The till tablet reads `data/orders.json` directly, including the stored `orderTotal` on each closed order.
- The accountant's spreadsheet imports the weekly sheet by its column headings (`member,orderTotal,delivery,charged`).

## Usage

```
npm run weekly -- 2026-W48
npm run statement -- "Nell Garside"
npm run friday -- 2026-W48
npm test
```
