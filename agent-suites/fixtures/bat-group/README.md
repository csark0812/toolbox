# Bat group

Bat records for the West Penwith Bat Group: what members heard on their detectors or saw at roosts, and where. Records go to the county records centre each winter.

## Grid references

Each record has an Ordnance Survey grid reference: two letters for the 100 km square (`SW` covers most of West Penwith), then the eastings and the northings, the same number of digits each. More digits mean a smaller square: `SW 45 33` is a 1 km square, `SW 4521 3388` is 10 metres.

Members type references in however they write them in the field.

## Data

- `data/records.csv`: every record, with the date, the species, the grid reference as typed, and who recorded it.

## Usage

```
npm run records   # every record
npm run species   # how many records of each species
npm test
```
