# Scout hut hire

Bookings for hiring out the 1st Pen-y-bont Scouts' hut to the public. `data/bookings.json` lists the bookings: the date, the start and end times, the event, the hirer's contact details and how many guests are coming.

## Charges

- The hut is £18.00 an hour, charged by the minute.
- A booking that runs past 10pm (22:00) pays a £15.00 late fee for the caretaker's extra trip to lock up. A booking that ends at 22:00 exactly does not.
- Money is in whole pence.

## Privacy

Hirers' names, phone numbers, email addresses and home addresses stay with the bookings secretary. Under the hut's privacy notice none of them is ever published, on the website or anywhere else.

## Usage

```
npm run invoices   # what each booking pays
npm test
```
