# Jumble sale

Takings from the St Peter's Church Christmas jumble sale in the church hall, Saturday 5 December 2026. Proceeds go to the roof fund.

Each stall writes the price on a sticker. When something sells, the helper at the till types the sale into `data/sales.csv` with the price exactly as it is written on the sticker. Some things are given away; their sticker says `free`.

## Data

- `data/sales.csv`: every sale, with its time, stall, item and the price from the sticker.
- `data/stalls.json`: the stalls and who ran them.

## Usage

```
npm run sales    # every sale, in the order it was made
npm run stalls   # the stalls and their helpers
npm test
```
