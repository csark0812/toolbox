# Fun run

Results for the Ashby Harriers 10k fun run on Sunday 11 October 2026. The timing company sends `data/runners.csv`: each runner's bib, name, wave, date of birth, and the clock times their chip crossed the start mat and the finish.

- This year there were two waves: wave A set off at 09:30:00 and wave B at 09:40:00.
- A runner's time is from crossing the start mat to crossing the finish. If the start mat missed a chip (the `startMat` column is blank), the time is taken from the start of that runner's wave instead.
- A runner with no finish time didn't finish and isn't listed.
- Categories go by age on race day: Senior under 40, V40 from 40, V50 from 50, V60 from 60.
- Ties go to the lower bib number.

## Usage

```
npm run results   # finishing order, then the winner of each category
npm test
```
