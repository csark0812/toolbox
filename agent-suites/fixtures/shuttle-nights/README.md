# Badminton club

Bookings for Cefn Coed Badminton Club's Tuesday and Thursday nights at the leisure centre. `data/members.json` lists the members and the credit they have paid in advance; `data/nights.json` lists the club nights with who is booked and who is waiting.

## How booking works

- A club night has 12 places: three courts, four players a court.
- Members buy nights in advance, a block of 10 for £45.00, so a night is £4.50. Booking a place takes £4.50 off the member's credit; a member with less than £4.50 credit cannot book.
- When all 12 places are taken, a member who books goes on the waiting list. Nothing is taken off their credit while they wait.
- If a booked player drops out, they get the £4.50 back as credit, and the first person on the waiting list who has enough credit moves up and pays for the place.
- If the leisure centre needs the hall and the club cancels a night, everyone booked on it gets their £4.50 back as credit.
- Money is in whole pence.

## Usage

```
npm run nights   # the coming nights and places left
npm test
```
