---
name: smooth-states
description: Load when a page feels choppy, jumps, flickers or flashes between loading, empty, error and finished states, or when building a screen that waits on data. Films it and checks every frame.
---

# Smooth states

<!-- source-of-truth: how a screen moves between its states, and the film check that proves it. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=smooth-states/scripts/** -->

A screenshot shows the start and the end. What feels choppy happens in between, so design the changes and then film them. The project's own loading, motion and design rules outrank this skill; use its skeleton, transition and duration parts before you write any.

## 1. List the changes before building

Write one line for each change between states, not for each state: first load, search again, filter, open, save, fail, retry, empty, back. For each, say **what stays put**, **what changes**, and **what shows while waiting**. Do it for a quick answer and for a slow one. A list with "a loader" in several places is the usual cause of a choppy page.

## 2. Design rules

- **Avoid the wait first.** Reuse an answer already on the page, ask for things together, and fetch the next step early.
- **Keep what is there.** When a screen already on show asks for data again, leave the old content up, dimmed once the wait passes 300ms, and swap it when the answer lands. The same goes for a start screen when the first search runs. A skeleton is for a place that has never had content.
- **No loader for a quick answer.** Show a loader only after 300ms; if an answer usually takes 300 to 450ms, wait 500ms. Hold the space empty until then. Once shown, keep it 300ms. Labels such as "Saving…" answer a click, so they show at once and also stay 300ms. Do this in one shared place, not per component.
- **Smooth is never slower.** That short hold is the only time ready content may wait. The main content never waits for images, counts or side lists; a later part gets its space reserved and fades in alone. Secondary parts that arrive close together may share one fade.
- **Same box.** The placeholder, the error and the empty message have the height, columns and gaps of the content. Reserve room for images, counts and scrollbars. Where a height can't be known, put that part last; if it can't be last, glide the height open.
- **One kind of loader per region;** never a spinner, then a skeleton, then content.
- **Controls keep their size** while their label changes: "Save", "Saving…" and "Saved" share one width. The result and the end of "Saving…" show together.
- **One change, one motion.** Content fades over its placeholder in 150–250ms, in the same box; the fading placeholder takes no clicks (`pointer-events: none`). The same kind of change moves the same way everywhere. Removed rows close up smoothly, all the way to zero, with margins and borders included.
- **Answer input at once.** Never delay a click's own response to make it look smooth. With reduced motion, keep the fades short and drop the travel.

## 3. Film it

Run the app on a port you know is yours, against a mock or test data: the first film really sends the writes. From the project:

`node <skill>/scripts/film.mjs <url> --api <part of the API path> --steps steps.json`

It films the page at 1440 and 390px, three times each: with the real waits, with every API answer after 40ms, and after 1.5s. It measures every element on every frame. The steps file is a list such as `[{"click":"role=button[name=/try again/i]"},{"type":["#q","kelp"]},{"key":"Enter"},{"back":true}]`; cover the changes from step 1, and use a step's `wait` when a change takes longer than 2.5s. Film errors and retries in a second run with `--fail <part of the path>`: the first matching call to each address fails, the next one works (`"POST http…/members"` picks one method). Give that run its own `--out <folder>`, and restart a mock server that keeps state between films. A ten-step film takes about two minutes.

Open the picture of how each step ended first: it shows whether the film reached the right screens.

- **FAIL**: something jumped or changed size in one frame without the user touching it, or showed for under 150ms. Fix each one.
- **LOOK**: a hard cut, a brief loader, several loaders ending one after another, or a jump that answers a click. Open the sheet it prints, which has the frame before and after each, and decide. A click that opens a new view at once is fine, so leave that LOOK; a skeleton cutting to content is not.
- A step that failed, and frames under a view transition, were not checked.

Fix causes, not single findings: most share one loading helper or one missing height. Film again after the last change. For a screen recording from the user, look at its frames first, find the same change in the app, then film that.

## 4. Reply

Say what moved or flashed before and what it does now, how many changes were filmed and at which speeds, and what you left and why. If the page existed before, say whether its content now shows sooner or later. Never call it smooth from a screenshot or from reading the code.
