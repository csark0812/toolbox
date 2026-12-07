# Drama society

The box office for the St Just Players' pantomime, Aladdin, at the St Just Institute in January 2027: four performances, 250 seats each.

## Tickets

Every ticket has a code printed on it as text and as a barcode, like `PAN-3-042-G`:

- `PAN`, the show (last year's Robin Hood was `ROB`);
- the performance, `1` to `4`;
- the seat number, three digits from `001` to `250`;
- a check letter, so a mistyped code doesn't match a real ticket.

The check letter is worked out from the first seven characters without the hyphens (`PAN3042`): each letter counts as its place in the alphabet (A is 1, Z is 26) and each digit as itself; multiply the first by 1, the second by 2 and so on up to the seventh by 7, add them up, and take the remainder after dividing by 26. A remainder of 0 is `A`, 1 is `B` and so on to 25, `Z`.

## Data

- `data/show.json`: the show, its performances and the seats.
- `data/sold.csv`: every ticket sold, with its code.
- `data/scans/`: at the door, each ticket scanned (or typed in when the scanner can't read it) goes on a line of `perf-<performance>.txt`.

## Usage

```
npm run sold   # tickets sold and left for each performance
npm test
```
