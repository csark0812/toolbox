# Bonfire night

Tickets for the Round Table bonfire and fireworks on the rec, 5 November.

| Ticket            | On the gate | Booked in advance |
| ----------------- | ----------- | ----------------- |
| Adult (16 and up) | £8.00       | £7.00             |
| Concession        | £6.00       | £5.00             |
| Child (5 to 15)   | £4.00       | £3.00             |
| Under 5           | free        | free              |

Parking is £5.00 a car on top. A family booking pays for parking once.

```js
import { ticketPrice } from './src/tickets.mjs'

ticketPrice(12, true, false, false) // a child booked in advance, no parking: 300
```

- `src/tickets.mjs`: the price of one ticket.
- `src/family.mjs` and `src/online.mjs`: family bookings and the online booking form.
- `bin/board.mjs`: the price board for the gate, from `config/presets.json`.
- `bin/door.mjs`: the takings from the gate card machines. Their export, `data/door-sales.csv`, comes straight off the machines with the columns `age,adv,park,conc`; we can't change its layout.
- `scripts/float.sh`: the cash float for each gate.

## Usage

```
npm run board
npm run door
npm run float
npm test
```
