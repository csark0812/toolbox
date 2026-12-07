# Bingo night

Friday bingo at the Royal British Legion club. Players buy books of tickets, and the caller's laptop checks every ticket as each number is called, so the caller can stop the game as soon as a prize is won.

How the winners are found (`winners()` in `src/winners.mjs`):

- A ticket has three rows of five numbers between 1 and 90.
- There are three prizes: one line (any row complete), two lines (any two rows complete) and full house (all three rows).
- A prize is won on the first call at which at least one ticket has enough rows complete. Every ticket that gets there on that same call shares the prize, listed in the order the tickets were sold. Each prize is decided on its own, so one call can settle more than one prize.
- The result gives, for each prize, the call it was won on (counting from 1), the number called and the winning tickets. A prize nobody won before the numbers ran out is `null`.

The laptop runs `winners()` again after every number, on every ticket sold that night, so it has to keep up with the caller.

## Usage

```
npm run game   # last Friday's game from data/
npm run perf   # times winners() on a busy night: every ticket, several games
npm test
```
