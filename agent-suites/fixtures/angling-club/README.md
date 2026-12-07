# Angling club

Match results and the winter league for the Elland and District Angling Club. Matches are fished on Sunday mornings from November to March, six pegs a match, five hours on the bank.

## How a match is scored

Each angler's catch is weighed at the end. The heaviest weight wins. Equal weights share the higher place. An angler who fished but did not weigh in (DNW) gets no place and no points. The others get one point for each angler who weighed in, less their place, plus one: on six weighed pegs the winner gets 6 points and last gets 1.

The league adds up points across the season, then total weight to split anglers on the same points.

## Weights

Weights are written the way they are read off the scales: pounds, a hyphen and ounces. `12-04` is 12 lb 4 oz and `8-2` is 8 lb 2 oz. `DNW` means did not weigh.

## Data

- `data/matches/`: one file for each confirmed match, with every peg, angler and weight.
- `data/pending/`: matches weighed in on the bank but not yet checked by the steward.

## Usage

```
npm run results -- <match>                       # placings for one match, e.g. 2026-11-08-ryburn
npm run league                                   # the winter league table
npm run weigh -- <match> <peg> <angler> <weight>  # record a weigh-in on the bank (into data/pending/)
npm run confirm -- <match>                       # the steward confirms a pending match
npm test
```
