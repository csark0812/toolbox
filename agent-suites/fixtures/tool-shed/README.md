# Tool shed

The lending records for the Hayle Tool Shed, a tool library run by volunteers from the old lifeboat store on Saturday mornings.

## Lending rules

| Category          | Loan period | Deposit |
| ----------------- | ----------- | ------- |
| Power tools       | 7 days      | £10     |
| Ladders and steps | 3 days      | £12     |
| Garden tools      | 14 days     | £5      |
| Hand tools        | 14 days     | none    |

A tool is due back on the day its loan period ends. Bring it back by closing time that day and there is nothing to pay. After that the fine is 50p for each day late, up to £5 for a loan. Deposits are paid back when the tool comes back, less any fine.

## Data

- `data/categories.json`: loan periods and deposits (in pence).
- `data/tools.json`: every tool and its category.
- `data/members.json`: members' names and phone numbers.
- `data/loans.json`: every loan, with the dates the tool went out and came back (`null` while it is still out).
- `docs/welcome-letter.md`: the letter new members get when they join.

## Usage

```
npm run catalogue          # what we lend, by category
npm run fines              # fines on tools that have come back
npm run overdue -- <date>  # tools still out past their due date, with who to ring
npm run members            # the members list
npm test
```
