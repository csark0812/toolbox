# Ukulele club

Records for the Calder Valley Ukulele Club, who meet every Wednesday evening in the back room of the Fox and Goose in Hebden Bridge.

## Subs

| Who         | Each session |
| ----------- | ------------ |
| Members     | £3           |
| Concessions | £2           |
| Guests      | £3           |

Concessions are for members who are students, unwaged or over 70. Guests pay the same as members and their first session is not free. Subs are paid on the night into the tin.

## The songbook

Everyone has a printed songbook with one song on each page. The index lists the songs in alphabetical order of title, ignoring capitals, with the page and the key.

## Data

- `data/songs.json`: every song in the book, with its page and key.
- `data/members.json`: members, and whether they pay the concession rate.
- `data/sessions.json`: who came to each session, and any guests.
- `data/rates.json`: the subs for a session, in pence.
- `docs/poster.md`: the poster in the pub and the library.

## Usage

```
npm run index      # the songbook index
npm run takings    # what should be in the tin for each session
npm run members    # the members list
npm test
```
