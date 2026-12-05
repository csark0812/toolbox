# Skittles league

The league table for the Helston and District Skittles League, Division One. The winners get the Coronation Cup at presentation night.

## Rules

- Six teams play each other home and away, ten matches each.
- A match is twelve legs. The team that wins more legs wins the match and gets 2 points; six legs each is a draw and both teams get 1 point.
- A match that cannot be finished is marked `abandoned` and replayed later. Only the replay counts.
- Teams level on points are separated by leg difference (legs won minus legs lost), then by legs won.

## Data

`data/results.json` has one entry per match, with the week, the home and away teams, the legs each side won and the status. Weeks 1 to 5 were typed in from the captains' paper cards. From week 6 the captains enter their results through the league app, which adds them to the file.

## Usage

```
npm run table
npm test
```
