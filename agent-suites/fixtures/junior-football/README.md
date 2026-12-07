# Ashworth Juniors

Match lists, kit orders and the website for Ashworth Juniors FC, a junior football club in the Rossendale valley. Matches are on Saturday mornings at Ashworth Moor playing fields.

## Teams

| Team           | Code | Web page                  | Manager        |
| -------------- | ---- | ------------------------- | -------------- |
| Under-9 Reds   | U9R  | site/teams/u9-reds.html   | Dean Whittaker |
| Under-9 Blues  | U9B  | site/teams/u9-blues.html  | Sarah Nuttall  |
| Under-11 Reds  | U11R | site/teams/u11-reds.html  | Tony Ashworth  |
| Under-11 Blues | U11B | site/teams/u11-blues.html | Kerry Pilling  |
| Under-13 Reds  | U13R | site/teams/u13-reds.html  | Mark Holden    |

Parents add their team's matches to their phones by subscribing to its calendar, at `https://ashworthjuniors.org.uk/calendar/<team>.ics` (for the under-11 reds, `calendar/u11-reds.ics`).

## Data

- `data/teams.json`: each team's name, code, web address (`id`) and manager.
- `data/matches.json`: every match this season.
- `data/kit-orders.csv`: kit orders, by team code.
- `site/`: the website, built from the data with `npm run build` and uploaded as it is.
- `docs/`: the registration and kit forms.
- `newsletters/`: the newsletters as they were sent.

## Usage

```
npm run build                # rebuild the website in site/
npm run matches -- <team>    # one team's matches, for example u11-blues
npm run kit                  # kit orders by team
npm test
```
