# Boules club

The "join us" page for Aberaeron Boules Club. `index.html` comes from the club's website builder, so the look of the page is set in `styles.css` only.

## How the page should work

- Everyone can use it with a keyboard alone. Pressing Tab goes through every link, the membership choice, the name box and the button, in the order they appear, and whatever has focus shows a clear ring around it: at least 2px thick and standing out at least 3:1 from what is around it, on the green header, the sand page, the white boxes and the dark footer alike.
- The first Tab shows the "Skip to the joining form" link at the top of the page; until then it is out of sight.
- The membership choice is a set of radio buttons drawn as boxes; the arrow keys move between them and the chosen one is outlined in green.
- Hovering over a link or a button never makes its text harder to read: text keeps at least 4.5:1 against its background.
- Until someone hovers or tabs, the page looks exactly as it does now, on a computer and on a phone.

## Usage

Open `index.html` in a browser.

```
npm test   # checks the page from the website builder
```
