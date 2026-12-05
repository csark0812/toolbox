# Clay Barn Pottery

The classes page for Clay Barn Pottery. A static page: open `index.html` in a browser. The markup comes from the designer who built the site and is shared with the booking system, so it stays as it is: fixes go in `styles.css`.

## How it should work

- Everything you can click can also be reached with the Tab key, and whatever has the keyboard focus shows a clear ring: at least 2px thick, in a colour that stands out at least 3:1 against the background around it. The header is dark and the rest of the page is light.
- The Classes menu opens when the mouse is over it, and also as soon as the keyboard moves into it, so every class in it can be reached with Tab.
- Hovering over or focusing a link or button never makes its words harder to read: they stay at least 4.5:1 against what is behind them.
- A whole class card is a link to book that class, but the "Kiln notes" link on each card still opens the kiln notes when you click it.
- Before anyone hovers, clicks or tabs, the page should look exactly as it does now, on a computer and on a phone.

`npm test` checks the stylesheet parses.
