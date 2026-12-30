---
name: smooth-states
description: Load when a page feels choppy, jumps, flickers or flashes between loading, empty, error and finished states, or when building a screen that waits on data. Films it and checks every frame.
---

# Smooth states

<!-- source-of-truth: how a screen moves between its states, and the film check that proves it. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=smooth-states/scripts/** -->

A screenshot shows the start and the end. What feels choppy happens in between, so design the changes and then film them. The project's own loading, motion and design rules outrank this skill; use its skeleton, transition and duration parts before you write any.

## 1. Write the wait down before building

For each place on the screen (the page, a pane, a list, a side rail), write one line: every step it waits for, in order, and the one look it has until the last step ends. A document pane may wait for its details, then a code chunk, then the file, then page sizes, then the first paint. That is one wait with five steps, not five loaders. Most choppy screens come from each step bringing its own loader.

Then list the facts that arrive late and change the layout: a role that adds buttons, a count, a banner, a file that may not exist.

## 2. Design rules

**One wait, one look**

- The outermost place owns the loader, from the first frame to the last step. Mount it once; steps inside report ready and draw nothing of their own. No spinner that turns into a skeleton, and no skeleton remounted at a new step, which restarts its shimmer.
- Pick the look by where it ends: the skeleton has the shape, width and position of the finished view. When the end is not known yet (a file or only an abstract), use one plain sheet that suits both. Rails, badges and toolbars beside it sit where the real ones will, placed by the same layout code.
- **Unknown is not empty.** Data that has not arrived is "loading", never "none". Do not show an empty message, a fallback view or a signed-out look until the answer says so.
- **Late facts wait together.** Hold the parts that depend on a late fact and show them as one, rather than adding a button, a row or a banner to a finished layout. Example: a document pane with a side rail. The document lands as soon as it can; the outline, notes and Add note button land once, together, in the rail's reserved place, with the document or after it, never before.
- A new view opens at once with its skeleton; the old page never stays up unanswered. A view already in the cache opens with no loader.
- Asking again on a screen that has content keeps that content up until the answer lands. No skeleton.

**Quick, plain motion.** Use the project's motion tokens and swap component. Without them:

| Change                                                  | Motion                                                                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Skeleton to content                                     | Content fades in as the skeleton fades out over it, 200 to 320ms, eased in and out. If the heights differ, the box glides on the same beat.    |
| Text to other text (new results, another tab, a filter) | Swap at once, or take the old text away at once and fade the new in over 120ms at most. Two texts must never be readable on top of each other. |
| A label, count or button state                          | At once, in a box that keeps its size.                                                                                                         |
| A row added or removed                                  | Height glides to its end in about 200ms, margins and borders included; check no gap is left at the end.                                        |

- Motion never delays content: no minimum loader time, no waiting for a fade to end.
- A heavy view that blocks drawing eats its own fade. Mount the skeleton's replacement a frame later, or in parts.
- With reduced motion, swap at once.

## 3. Film it

Run the app on a port you know is yours, against a mock or test data: the first film really sends the writes. From the project:

`node <skill>/scripts/film.mjs <url> --api <part of the API path> --steps steps.json`

It films the page at 1440 and 390px, three times each: with the real waits, with every API answer after 40ms, and after 1.5s with code that loads later held back too. It measures every element on every frame. The steps file is a list such as `[{"click":"role=button[name=/try again/i]"},{"type":["#q","kelp"]},{"key":"Enter"},{"back":true}]`; cover the changes from step 1. Each step is watched for 2.5s; when calls wait for each other, set its `wait` to 1500 for each call in the chain plus 2000. If the phone layout needs other clicks, run it once per width with its own steps and `--widths`. `{"scroll":[".rail",300]}` scrolls an inner area. For a page behind a log-in, pass `--state` with a Playwright storage state file; raise `--load-ms` until the first screen is ready, above all on a dev server. Film errors and retries in a second run with `--fail <part of the path>`: the first matching call to each address fails, the next one works (`"POST http…/members"` picks one method). Give that run its own `--out <folder>`, and restart a mock server that keeps state between films. A ten-step film takes about two minutes.

Open the picture of how each step ended first: it shows whether the film reached the right screens.

- **FAIL**, fix each one:
  - `reload`: a second loader took over from another in the same place.
  - `backwards`: content was replaced by a loader nobody asked for, so it was shown too early.
  - `ghost`: two texts were readable on top of each other.
  - `jump`, `resize`, `flash`: something moved or changed size in one frame without the user touching it, or showed for under 150ms.
- **LOOK**: a skeleton that cut to content, a brief loader, several loaders ending one after another, or a jump that answers a click. Open the sheet it prints, which has the frame before and after each, and decide. These are fine: a cached view that opens at once, a new view that opens at once on its skeleton (`cut`), and a skeleton that fades early because the answer was quick (`flash`).
- A step that failed, and frames under a view transition, were not checked.

Fix causes, not single findings: most share one loading helper or one missing height. Film again after the last change, twice, because timing varies. For a screen recording from the user, look at its frames first, find the same change in the app, then film that.

## 4. Reply

Say which places wait, for which steps, and the one look each has; what moved or flashed before and what it does now, how many changes were filmed and at which speeds, and what you left and why. If the page existed before, say whether its content now shows sooner or later. Never call it smooth from a screenshot or from reading the code.
