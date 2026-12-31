---
name: smooth-states
description: Load when a page feels choppy, jumps, flickers or flashes while it loads or changes state, or to check that it does not. Films the running page and checks every frame.
---

# Smooth states

<!-- source-of-truth: the film check that finds choppy changes between a page's states. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=smooth-states/scripts/** -->

A screenshot shows the start and the end. What feels choppy happens in between, and reading the code misses it, so film it. How the page should load, move and look is the project's call: follow its own rules and its own skeleton and transition parts.

## 1. Film it

Run the app on a port you know is yours, against a mock or test data: the first film really sends the writes. From the project:

`node <skill>/scripts/film.mjs <url> --api <part of the API path> --steps steps.json`

It films the page at 1440 and 390px, three times each: with the real waits, with every API answer after 40ms, and after 1.5s with code that loads later held back too. It measures every element on every frame. The steps file is a list such as `[{"click":"role=button[name=/try again/i]"},{"type":["#q","kelp"]},{"key":"Enter"},{"back":true}]`; cover opening the page, its main moves and going back. Each step is watched for 2.5s; when calls wait for each other, set its `wait` to 1500 for each call in the chain plus 2000. If the phone layout needs other clicks, run it once per width with its own steps and `--widths`. `{"scroll":[".rail",300]}` scrolls an inner area. For a page behind a log-in, pass `--state` with a Playwright storage state file; film a public page both without it and with an old session cookie, because only the second waits for the session; raise `--load-ms` until the first screen is ready, above all on a dev server. Film errors and retries in a second run with `--fail <part of the path>`: the first matching call to each address fails, the next one works (`"POST http…/members"` picks one method). Give that run its own `--out <folder>`, and restart a mock server that keeps state between films. A ten-step film takes about two minutes.

Open the picture of how each step ended first: it shows whether the film reached the right screens.

- **FAIL**:
  - `reload`: one wait showed two loaders: a second one took over in the same place or elsewhere, or came back after a gap. Also the whole page loading itself again.
  - `backwards`: content was replaced by a loader nobody asked for, so it was shown too early, or a progress bar lost ground.
  - `replay`: text or a picture played its entrance twice, in one place or on a splash screen and then on the page, such as a logo that types itself in twice.
  - `blink`: something went away and came back within a second, with no fade.
  - `blank`: the page, or the place of a loader, was empty for 100ms or more between two states.
  - `ghost`: two texts were readable on top of each other.
  - `jump`, `resize`, `flash`: something moved or changed size in one frame without the user touching it, or showed for under 150ms. `flash` is also a page that jumps between light and dark.
- **LOOK**: a skeleton that cut to content, a brief loader, several loaders ending one after another, words replaced before anyone could read them (`swap`, such as a signed-out header), or any of the above after a click. What repeats on an even beat is one LOOK: fine for a pulse or a carousel, a fault for a refresh. Open the sheet it prints, which has the frame before and after each, and decide. These are fine: a cached view that opens at once, a new view that opens at once on its skeleton (`cut`), and a skeleton that fades early because the answer was quick (`flash`).
- A step that failed, and frames under a view transition, were not checked.

Fix causes, not single findings: most share one loading helper or one missing height. Film again after the last change, twice, because timing varies. For a screen recording from the user, look at its frames first, find the same change in the app, then film that.

## 2. Judge the findings

The film finds changes; your eye decides. It cannot tell whether a fade looks good, and on a busy machine or a dev server a dropped frame can turn a real slide into a `jump` or `resize`. Before you fix one, see it in its before and after frames and in a second film. Drop what comes from the app starting up.

Fix what is left, then film the same steps again. Check that content does not show later than it did.

## 3. Reply

Say which changes you filmed and at which speeds, what moved, flashed or reloaded before and what it does now, whether content shows sooner or later, and what you left and why. Never call a page smooth from a screenshot or from reading the code.
