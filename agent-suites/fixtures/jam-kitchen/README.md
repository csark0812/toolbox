# Jam kitchen

Packing and postage for Hedgerow Preserves, a two-person jam kitchen that sells through its website and the Saturday market.

- `src/packing.mjs`: which boxes an order needs and what they weigh.
- `src/postage.mjs`: what each box costs to post.
- `bin/dispatch.mjs`: the day's dispatch labels. It runs the steps listed in `config/steps.json`, in order, over each order in `data/orders.json`.
- `scripts/rates.sh`: the postage card for the packing table.
- `docs/PACKING.md`: notes for whoever is packing.

The shop website shows postage at the checkout. It installs this package and imports `postageFor` from `jam-kitchen/postage`.

`config/steps.json` is also read by the label printer's own software, which knows the steps by the names `packing` and `postage`.

## Usage

```
npm run dispatch
npm run rates
npm test
```
