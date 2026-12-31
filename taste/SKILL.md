---
name: taste
description: Load before writing markup to build, redesign or restyle a page, screen, panel, popup or component, or when the user calls a design ugly. Not a single CSS bug.
---

# Taste

<!-- source-of-truth: how to design a page or screen that is clear at a glance and has character, and the screenshot look-and-fix loop. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=taste/scripts/** -->

A page wins when a person gets what they came for at a glance, and then enjoys it. Practical comes first, character second, and the best pages have both, like a good weather app: the answer on top, all the data under it, on something beautiful. User instructions, the project's brand and its design system outrank everything here, and so does the user's taste profile when it exists (`$TASTE_PROFILE`, default `~/.agents/taste-profile.md`).

## 1. Decide what the page is

Write two lines before any code:

- **Who is looking, and what they need in the first two seconds.** That is the largest thing on the page.
- **Work or welcome.** A _work_ screen is used: to get something done or to check something quickly (a shop desk, an inbox, a dashboard, settings, "is it open?"). Function leads there. A _welcome_ page makes someone want a thing (a trip, a show, a product). Form leads there. Do not dress a work screen as a welcome page, even when its subject is fun.

In an existing product, read the screen, its siblings and its components first, and build from those parts. Section 4 then means the product's own character, not a new one. When the layout of a whole screen is open and the user can answer, load the `swatches` skill, show two or three different first screens, and build the one they pick.

## 2. Lay it out

- Show the whole picture: everything needed to decide or act, in one view and one clear order. Never hide what the person came to compare.
- **Work screen:** calm ground, one accent colour, one list or table that does the job, one open item beside it. State shows as an icon with a word, a position or a small chart, the same way everywhere. It looks like a very good tool, not like the subject: no scene, no painted material, no poster-size type, and no second view that repeats the first.
- **Quick check on a phone:** the answer, the one or two facts behind it, and the action. Use one picture only if it is the answer (a route with the closed part marked). Put the rest below in plain rows, and leave out what does not change the decision. Clear is not enough: if it feels like a lot, it is.
- Show who or what is there, not a code for it: a taken room shows who is in it.
- **Welcome page:** one striking thing, usually a real photograph or the object itself, large and full of depth. Put the key facts together, next to the action, not scattered in corners. The page flows as one piece. Every section below the first one must answer a question the visitor has, and be as well made as the first; cut the ones that only fill space.
- Say in one plain line what this is, near the top. A name and a photo do not explain themselves.
- Give a thing the space it is worth: a small extra never gets a full screen of its own.
- Steps go in the order they are done, one clear line each.
- Build every state (empty, loading, error, saved, hover, focus), and give the phone its own arrangement with the same thing first.

## 3. Cut the words

- A fact is a fact, not a sentence: date, time, price and place each stand alone, with a short label only if the value is unclear without it.
- Draw a number only when its size, share or time matters to the decision. A chart of something obvious is clutter.
- Delete any line that explains the design, repeats what is visible, or states the obvious.
- Cutting must not leave a riddle. Read each line as a stranger: "40 minutes by boat", not "The boat"; "Meet your host, Una", not a bare name. A person's name comes with who they are, and a time with AM or PM.
- Never invent facts, customers or numbers.
- Headings name the thing. Buttons say what happens in two or three words; the details sit beside them. No slogans.

## 4. Give it character

- Take it from the subject: its real objects, materials, light and colours. One idea, carried through type, colour and shape.
- Use real depth where it helps: photographs, light, layers, texture. Flat blocks of bright colour stacked down a page look like a generated flyer: use one strong colour area at most.
- One consistent set of type, corners, icons and spacing. Edges line up.
- If you have seen this page before, change the idea, not the colours.

## 5. Look at it

```bash
node <skill>/scripts/look.mjs <project-folder-or-html-file-or-url>
```

It photographs the page at 390 and 1440px, prints FAIL and WARN lines, and gives the path of one sheet. Set `CHROME_PATH` if Chrome is not found; in a sandbox add `CHROME_ARGS="--single-process --no-zygote"`. For custom motion add `--motion`, and run `<skill>/scripts/motion-probe.mjs <url>` on a live page. If no browser runs, say the page is unverified.

Look at the page at its real size and also shrunk to a quarter. In the small one, can you still tell what the page is, what matters most and what to do? Then fix, in this order:

1. The thing they need is not the first thing seen.
2. The page is busy: remove a colour, a box or a repeated item until it is not.
3. A sentence that should be a fact, a picture or nothing.
4. Anything clipped, misaligned, or empty for no reason.
5. It is clear but dull: make the one striking thing stronger, not more things.

Fix every FAIL too, then look again.

If the page loads data or anything on it animates, also load the `smooth-states` skill once the look is settled, film the opening and the main moves, and fix what it finds. A sheet shows how the page ends up, not a logo that plays twice on the way there. A still page needs no film.

In the reply, say what you built, what you checked, what is still weak, and anything you made up as a stand-in.
