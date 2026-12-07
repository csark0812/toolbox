# Badminton club

Membership records for Llanidloes Badminton Club, who play at the leisure centre on Tuesday and Thursday evenings.

## Voting at the AGM

Members can vote at the AGM if, on the day of the meeting:

- they are 18 or over, and
- their subs are paid up: paid in the twelve months up to and including the day of the meeting.

Honorary life members don't pay subs and can always vote. There is no separate junior membership; members under 18 play and pay like everyone else but cannot vote.

The meeting is quorate when at least a third of the members who can vote (rounded up) are there. A vote taken at a meeting that wasn't quorate doesn't count.

## Data

- `data/members.csv`: every member, with their date of birth and the date their subs were last paid (both dd/mm/yyyy, as the treasurer's spreadsheet writes them). Honorary members have no payment date.
- `data/agm.json`: the date of this year's AGM and everyone who signed in.

## Usage

```
npm run voters   # who can vote, and the quorum
npm run quorum   # who signed in, whether they can vote, and whether the meeting was quorate
npm test
```
