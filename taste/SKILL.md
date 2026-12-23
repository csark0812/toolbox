---
name: taste
description: Load before writing markup to build, redesign or restyle a page, screen, panel, popup or component, or when the user calls a design ugly. Not a single CSS bug.
---

# Taste

<!-- source-of-truth: portable visual direction, page and screen craft, and the screenshot look-and-fix loop. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=taste/scripts/** -->

A model's default page is the average of every page it has seen. This skill swaps each default for a choice drawn from the subject, builds them in full, and looks at the result in a real browser. User instructions, the project's brand and its design system outrank everything here. When the repository has its own design or component skill, load that as well before you add a new component, page or token; to change what a screen already has, its siblings show the same parts.

**Utility comes first.** A page that does not do its job has failed, however it looks: the reader finds what they came for, the action works, the content is complete, and it loads fast and reads on a phone. Every choice below, wow included, serves that job and never costs it.

Work in few, large steps; every extra tool call re-reads the whole conversation. After loading this skill, the whole job is five turns and the reply:

1. One command that lists the project and prints its source files, each capped, for example `cd <project> && ls -R && for f in README* *.html *.css *.js; do echo "== $f"; head -c 6000 "$f"; done && head -n 5 data/*`: list data files and show their first lines, never the whole file. **Unless the job is a small surface (below), add `<skill>/references/page.md`: its steps are the job.** Also add `<skill>/references/app-screens.md` and `<skill>/references/good-screens.md` for a whole app screen, `<skill>/references/ux.md` for anything with a form, flow, calculator, filters or settings, `<skill>/references/motion.md` only for a flow or custom motion beyond the rules below, `<skill>/references/range.md` for a person's site, a brief that asks for character, or several directions to compare, and `<skill>/references/showpiece.md` for a showcase (a portfolio, a launch, a brand page, or a request to wow). No separate look-around first, and never print or open those files again afterwards: raise the cap in this one command if a file matters in full.
2. One command that writes every file whole (heredocs) and ends by running the camera, with `--motion` for a showcase or any custom motion.
3. The camera's sheet opened, and its motion sheet too when filmed.
4. One command that applies every fix (rewrite a file, or one script with all the replacements; never one edit per change), runs the camera again with `--fails-only` and prints `git status --short`.
5. The sheet (and motion sheet) opened again.

A showcase adds passes after these five, on its one showpiece only, until it holds up beside the references ([showpiece](references/showpiece.md)).

**Small surface in an existing product.** For one panel, popup, dialog, component, or a change to a screen that exists, keep the product's design system and scale the work down: read the component and its nearest siblings instead of the whole project, reuse their tokens, spacing and radii, and skip the page steps and the showpiece. For settings, a list, notifications, a form, sharing, or an empty or error screen, print [good screens](references/good-screens.md) in that same command and build to its section. Still build every state (empty, loading, error, saved; hover, press and focus), look at it in the real page in light and dark, and fix what looks off; a small harness that renders the component with sample data will do when the app cannot run. Never hand over a screen you have not seen without trying the sandbox flags in [Look at it](#look-at-it).

**When the ask is to make a screen look good, draw three directions before you touch the product's code.** The first layout you think of is the safe one, and a safe screen reads as boring. In one scratch HTML file, in a new temporary folder of its own (inside the project only when the build needs it), draw the screen three times with the product's tokens and its real content, each to finished quality at the size it is used. Each direction gives a different thing the lead and has a different shape: two that differ only in spacing, borders or sizes count as one. At least one shows its main content instead of writing it out: the thing's own picture, figure, cover, mark or colour, its people as avatars, an amount drawn as a length or a position. It uses only what the data really holds: a grey box standing in for a picture, or a bar under a number that already says it, is decoration. Photograph the file, open the picture, and pick the one a reader would stop at that still does the job fastest. Build that one with the product's real parts, keep every action and fact that worked, then delete the scratch file. If all three look like plain text in rows, none is good enough: draw again. When the user names one part to fix, skip this and change only that part.

**It belongs to this product.** A page looks machine-made when the reader has seen it before, or when it could carry any other product's name. Before the markup, write one line in your notes: what only this product has on this screen (its real objects, its words, its mark, the way it already shows them) and where that shows. On a small surface one such touch is enough, such as the product's own mark or its own way of drawing an avatar; it replaces something generic and never adds a decoration or sample content. Every screen, a log-in or an error page included, also says in plain words what it is and what to do next: a plain screen that is clear beats a handsome one that leaves the reader guessing. When a screen is about one thing, such as the group someone is invited to, let its real name, people and recent work carry the screen: neither text alone nor a sketch made of grey placeholder bars says what it is. Put it all on one card, with the people as a row of avatars and one count, and leave out a list of features under the button.

One misplaced element sinks a whole screen. Lay out by these rules while writing the markup, and check them again in every picture, phone included:

- **A card holds rows, never the names of its columns.** Column names such as "In app" and "Email" go above the card, on the same line as the group's description, each centred over its own column of switches.
- **One size per kind of control**, and dividers inset equally on both sides.
- **The main button ends the form it submits**, under the last field and in the same column, not under a preview or across the page. It is the widest and strongest button there.
- **On a phone the list or form comes first and is never cut off.** A preview goes below it, not away; a sticky footer never covers content.
- **Every row leads with the thing's own name**, in full and in the face the product uses for that kind of name, even when several share it. What tells them apart comes right under it. The phrase that rows repeat ("commented on") stays small. Unread rows are plainly heavier than read ones.
- **Names and titles are never cut.** Let them wrap to a second line, on a phone too, before you use an ellipsis.
- **Show the whole of a short list.** Up to about a dozen rows stay visible; "Show all" is for lists that are really long. To bring an action nearer, put it at the top of its own section. What the screen is about (its name, its description) stays first, never moved under the list.
- **Use the fewest words that stay clear.** "In app", not "All in-app notifications". A field whose placeholder already says it ("Invite by email") needs no heading of its own, only an accessible name. This trims labels, never content: keep the line that shows what is inside, such as the note someone wrote or the message that came with an invite. Say each fact once: "8 members", not "8 members, 9 with you".
- **A preview stays quiet, and only where it helps.** A short form needs no panel beside it. A preview shows what the user typed, and plain placeholder shapes for the rest. A real paper, person or post used as sample content pulls the eye from the form; so do instructions, a list of features, or more than one or two kinds of thing.
- **One thing, one card.** What belongs to a person, a paper or a topic stays inside its card, sized to what it holds: no loose title above a row of boxes, and no box that is mostly empty.
- **Nothing is clipped:** initials in overlapping avatars, titles on a phone, a preview behind a button bar.
- **A second action sits beside the main button** and is quieter: never wider or heavier, in the product's usual link or outline style, keeping its arrow if it had one, and never red unless it destroys something. No box inside a box.

When the user's taste profile exists (`$TASTE_PROFILE`, default `~/.agents/taste-profile.md`), read it in step 1; it outranks every default here.

**Never use:** small uppercase letter-spaced labels anywhere (above the `h1`, above sections, as kickers); pill badges; gradient text, buttons or backgrounds; glows and resting shadows; frosted nav; three identical icon cards; everything centred; an accent-styled word in a headline; 01/02/03 numbering; wave dividers; emoji as icons, or an icon that only decorates. An icon that stands for the thing itself, such as each choice in a set of cards, sits on a soft round or square ground; a small bare one looks lost. [Direction](references/direction.md) has the reasoning if you need it.

## Look at it

```bash
node <skill>/scripts/look.mjs <project-folder-or-html-file-or-url>
```

It photographs the page at 390 and 1440px (set `CHROME_PATH` if Chrome is not found), labels every check as FAIL or WARN, and prints the path of one sheet: the phone column beside the desktop screens. Open that one image; open a single screen only to read detail. On the rerun, `--fails-only` prints just the FAIL lines and the sheet. Add `--motion` for a showcase or any custom motion: it also films the widest width (the first screen loading, the pointer crossing it, the page scrolling) into one `motion` sheet; open it to judge the motion, which still screenshots cannot show. A URL (a running dev server) works too.

For an app, or once the user is watching the live page, run `motion-probe.mjs <url>` after every motion change ([motion](references/motion.md) § Checking motion): it measures jumps, a page rebuilt under the visitor, the lead-then-showpiece handoff, the way back, and frame cost. Turn a recording the user sends into frames with its `frames` command before answering. From then on, reply with what changed, the link and the measured times; send screenshots only when asked. Before calling the work done, check each ledger line against the running page and report it as met or not.

Critique the sheet, not the code, in four lines in your notes: whether the page does its job (the reader's question answered, the action reachable, nothing missing); the five-second read of the first screen (can a stranger say who or what this is, and why this form?; with another product's name on it, would anything look wrong? If not, it is still generic); the three biggest visible problems (empty stretches, weak hierarchy, a generic tell, overflow, cramped phone layout, missing content); and whether the idea survives past the first screen. Fix every `FAIL` and all three problems in one editing pass, run the camera again and open the sheet again. Stop after that second look unless a `FAIL` remains, or the page is a showcase whose showpiece does not yet hold up beside the references. A sandbox often stops Chrome from starting: give it `--single-process --no-zygote` (`CHROME_ARGS="--single-process --no-zygote"` for the camera, or the same launch arguments in your own Playwright script) before giving up. If no browser can run even then, say the page is unverified.

In a git repository the pictures live inside `.git/`, so there is nothing to clean up; elsewhere delete `.taste/` before you finish.

## Reply

- **Direction:** the idea sentence, and one line each on type, colour and layout and why they fit; then one line per idea taken from [range](references/range.md): its name there, where it sits, and the particular from the brief that earns it.
- **What was built:** the sections, the states and the motion, the files changed, how the phone layout differs.
- **Looked at:** the widths, the camera's final FAIL and WARN counts, the top remaining weakness.
- **To replace:** every invented detail, inferred rule and drawn stand-in, and every line of copy rewritten in a redesign.

State only results from commands that ran after your last edit; claim a picture was reviewed only if you opened it after the last change. See [output-schema.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/v2/output-schema.md) § Work reports.
