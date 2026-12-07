# Scout hut bookings

The 1st Fenwick Scouts hut is let out to other groups when the scouts aren't using it. The bookings secretary types every booking into the spreadsheet as it comes in, and the hut's website checks them for clashes before it shows the calendar.

How clashes work (`clashes()` in `src/clashes.mjs`):

- Rooms are `hall`, `kitchen` and `den`. A booking for `whole hut` takes all three.
- Two bookings clash when they are on the same date, for the same room (or either is for the whole hut), and their times overlap. A booking that ends at 19:00 doesn't clash with one that starts at 19:00.
- Cancelled bookings never clash.
- The result is a list of pairs of booking ids, `[first, second]`, in the order the bookings were typed in: every clash of the first booking, then every clash of the second, and so on.
- Times are as typed by the secretary.

## Usage

```
npm run clashes   # clashes in this term's bookings
npm run perf      # times clashes() on the whole year's bookings
npm test
```
