# Nursery fees

Monthly invoices for Little Acorns nursery. `data/children.json` lists the children: their name, the family account they are billed to and whether they have funded hours (`funded`). `data/sessions.json` lists every session booked: the child, the date, and the start and end times. `data/terms.json` has the school term dates.

## Invoices

- Every hour of a session is charged at £6.50, worked out to the minute.
- A month's invoice covers every session from the 1st to the last day of that month.
- The invoice is rounded once, to the penny, at the end. Nothing is rounded session by session.

## Usage

```
npm run invoices -- 2026-09   # every child's invoice for September 2026
npm test
```
