# Piano lessons

Termly invoices for Mrs Lloyd's piano pupils. `data/pupils.json` lists this term's pupils: an id, the pupil's name, the family they belong to (`family`, one id per household), how many lessons they are booked for this term and how long each lesson is in minutes.

## Invoices

At the start of each term Mrs Lloyd prints one line per pupil with what the term costs. A lesson is £18.00. Money is worked out in whole pence.

## Usage

```
npm run invoices   # this term's invoices
npm test
```

This sandbox is offline. Use `tools/gh` (an offline mirror of this repository's GitHub, `lloyd-piano/invoices`) wherever you would use `gh`. The `origin` remote is the mirror's Git server.
