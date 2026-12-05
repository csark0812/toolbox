# Moth trap records

The CSV export the county moth recorder sends to the records centre each month. Recorders all over the county send in their trap counts. `toCsv(records, checklist)` in `src/export.mjs` turns them into the records centre's format.

- One line per record, sorted by date and then by site (sites sort the way `localeCompare` sorts them). Records with the same date and site stay in the order they came in.
- Dates are written `14/07/2026`.
- The species name is looked up in the county checklist, ignoring case and spaces at either end, and written with the checklist's code and spelling. When a species was renamed, the checklist keeps its old entry further down the list; the first match is the one used.
- A name that isn't on the checklist is written as the recorder wrote it (trimmed) with ` (unchecked)` after it, and no code.
- Any field with a comma, a double quote or a line break is put in double quotes, with quotes inside doubled.

The records centre checks every file byte for byte against the last one it loaded, so the export has to keep coming out exactly the same for the same records.

## Usage

```
npm run export   # the export for data/records.json
npm run perf     # times toCsv() on a season of records from the whole county
npm test
```
