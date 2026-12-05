# Lizard Community Bus

Everything for the volunteer-run minibus on the Lizard: the web page, the poster, the contact card people save to their phones, the market day calendar and the text reminders.

## Contacts

- Bookings: 01326 290415, Monday to Friday, 9am to 1pm
- Parish clerk (for complaints and lost property): 07700 290415
- Mullion surgery (passengers book their own appointments): 01326 290451

## Layout

- `data/service.json`: the service details the reminders use.
- `data/destinations.json`: where the bus goes and when.
- `web/index.template.html`: the web page. Run `npm run build:web` to make `web/index.html`, which is what gets uploaded.
- `poster/`: the poster text and what the QR code on it dials.
- `contact.vcf`: the contact card.
- `calendar/market-day.ics`: the weekly market day calendar invite.
- `newsletters/`: the newsletters as they were sent.

## Usage

```
npm run reminders
npm run build:web
npm test
```
