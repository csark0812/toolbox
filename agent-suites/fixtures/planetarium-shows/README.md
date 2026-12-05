# Moel Planetarium

The home page for Moel Planetarium. A static page: open `index.html` in a browser. The markup is shared with the ticket desk's screens, so it stays as it is: fixes go in `styles.css`.

## How it should behave

- Some visitors get motion sickness and set their phone or computer to reduce motion. For them nothing on the page moves by itself: no twinkling stars, no spinning orbit, no scrolling list, no pulsing button. The show cards are simply there from the start, and the links in the header jump to their section instead of gliding down the page.
- With motion reduced, the Tonight's sky list shows each item once, wrapping onto more lines as needed, with nothing cut off and nothing running off the side.
- For everyone else, everything moves just as it does now.
- The header stays on top of everything else on the page as you scroll, whatever the setting.
- Otherwise the page looks exactly as it does now, on a computer and on a phone.

`npm test` checks the stylesheet parses.
