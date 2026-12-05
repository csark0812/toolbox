# Rockpool Rambles

The page for our guided rockpool walks on the Penmon shore: this week's tide times, the walks and how to book. A static page: open `index.html` in a browser. The page itself is written out each week from the bookings spreadsheet, so only `styles.css` is ours to change.

## How the page should look

- It works on any screen from 320px wide up. The page never scrolls sideways and nothing runs off the edge or is cut off.
- The tide table keeps every column, and the text stays its normal size. On a narrow screen the table may scroll sideways inside its own section, but nothing else on the page scrolls sideways.
- The walk cards sit as many across as fit, down to one across on a phone. Long place names, tags, email addresses and web addresses wrap inside their card or line rather than running off.
- The map shrinks to fit a narrow screen and keeps its shape.
- On a desktop screen (1280px wide) the page has been signed off as it is, and should look exactly as it does now.

`npm test` checks the stylesheet parses.
