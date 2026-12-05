# Holiday cottages

Bookings for the four holiday cottages at Cwm Eithin farm. `data/cottages.json` lists the cottages, `data/bookings.json` the bookings (the guest's name, email address and phone number, the cottage, the day they arrive, the day they leave and how many are staying) and `data/cleaners.json` the cleaners and the cottages each of them looks after.

## Rules

- Guests arrive from 4pm and leave by 10am. A cottage can take a new arrival on the day the last guests leave: that is changeover day, when the cleaner comes in between them.
- Two bookings for the same cottage must never share a night.
- Guests' email addresses and phone numbers stay in the office. They are never sent to anyone outside it, the cleaners included.

## Usage

```
npm test
```
