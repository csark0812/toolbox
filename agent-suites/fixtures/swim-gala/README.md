# County gala entries

Works out which of our swimmers can be entered for the county age group championships, and what the entries cost.

## Qualifying rules

From the county's 2027 entry pack:

- The championships are for swimmers aged 9 to 13. Age is taken on the first day of the championships, 13 February 2027. (Until 2026 the county used age on 31 December of the championship year.)
- A swimmer can enter an event if their best time for it since 1 September 2026 is at or under the qualifying time for their age and sex in `data/standards.json`.
- Each event entered costs £6.50, paid to the county with the entries.

## Data

- `data/swimmers.csv`: name, date of birth and sex (`F` or `M`).
- `data/times.csv`: every time swum this season. Times from our club championships are typed in from the paper sheets in seconds (`35.62`). Times from the Penzance open come from the new timing system, which writes minutes and seconds (`0:35.00`, `1:17.10`).
- `data/standards.json`: the county qualifying times, by sex, event and age.
- `data/gala.json`: the championship dates and the entry fee.

## Usage

```
npm run entries
npm test
```

`npm run entries` lists the entries to send to the county and the cheque to write.
