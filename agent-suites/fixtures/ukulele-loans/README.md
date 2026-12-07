# Ukulele loans

The Strummers ukulele club lends instruments to new members for a few weeks while they decide whether to buy their own. Loans are kept in `data/loans.json`.

- A loan is for the number of days agreed when it goes out (`due` is the date it should come back).
- An instrument back late costs 20p a day, up to £10.00 for one loan.
- When an instrument comes back, the late charge is worked out there and then and written on the loan as `fine`, in pence. That stored figure is what the member owes for that loan from then on, even if the rate changes later.
- Reminder letters are filled in from `templates/reminder.txt`. The same template is used by the secretary's mail merge in Word, so its placeholders (`{{member}}`, `{{instrument}}`, `{{due}}`, `{{daysLate}}`, `{{fine}}`) must stay as they are. Which value goes in each placeholder is set in `config/letter-fields.json`.
- `npm run treasurer` writes the CSV the treasurer imports into the club accounts spreadsheet, which matches its columns by heading.

## Usage

```
npm run fines       # what each member owes in late charges
npm run overdue     # instruments still out past their due date
npm run letters     # reminder letters for overdue loans
npm run treasurer   # CSV for the club accounts
npm test
```

See `docs/LENDING.md` for using the functions from other scripts.
