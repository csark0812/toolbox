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

**Show designs before you build one.** Two honest tries at the same screen differ as much as two styles do, and only the user can say which is right. So when the job is a whole page or screen, or a new panel or popup, and its layout is still open, draw first and build second:

1. After reading the project, draw two or three first screens in the product's own fonts, colours and components, with real content, and photograph them at both widths. Load the `swatches` skill for this when it is installed: its Directions mode, or In app when the surface exists. Without it, write one HTML file each and run the camera on them.
2. Make them differ in what comes first and how the content is laid out, never only in colour or font. One stays close to the screen as it is.
3. Draw the first screen only: no extra states and no code in the product yet. Fix what is broken, not what is a matter of taste.
4. Show them side by side, one line each on what it puts first and what it gives up, and ask which one, or what mix. End the turn there.
5. Build only the pick, with the steps below, and keep every part the user named.

Skip this when the user already described or picked the layout, asked you to just build it, or wants one part changed. When nobody can answer (a scheduled or headless run), choose one yourself, build it, and say in the reply which others you considered.

Work in few, large steps; every extra tool call re-reads the whole conversation. After loading this skill, the whole job is five turns and the reply:

1. One command that lists the project and prints its source files, each capped, for example `cd <project> && ls -R && for f in README* *.html *.css *.js; do echo "== $f"; head -c 6000 "$f"; done && head -n 5 data/*`: list data files and show their first lines, never the whole file. **Unless the job is a small surface (below), add `<skill>/references/page.md`: its steps are the job.** Also add `<skill>/references/app-screens.md` and `<skill>/references/good-screens.md` for a whole app screen, `<skill>/references/ux.md` for anything with a form, flow, calculator, filters or settings, `<skill>/references/motion.md` only for a flow or custom motion beyond the rules below, `<skill>/references/range.md` for a person's site, a brief that asks for character, or several directions to compare, and `<skill>/references/showpiece.md` for a showcase (a portfolio, a launch, a brand page, or a request to wow). No separate look-around first, and never print or open those files again afterwards: raise the cap in this one command if a file matters in full.
2. One command that writes every file whole (heredocs) and ends by running the camera, with `--motion` for a showcase or any custom motion.
3. The camera's sheet opened, and its motion sheet too when filmed.
4. One command that applies every fix (rewrite a file, or one script with all the replacements; never one edit per change), runs the camera again with `--fails-only` and prints `git status --short`.
5. The sheet (and motion sheet) opened again.

A showcase adds passes after these five, on its one showpiece only, until it holds up beside the references ([showpiece](references/showpiece.md)).

**Small surface in an existing product.** For one panel, popup, dialog, component, or a change to a screen that exists, keep the product's design system and scale the work down: read the component and its nearest siblings instead of the whole project, reuse their tokens, spacing and radii, and skip the page steps and the showpiece. For settings, a list, notifications, a form, sharing, or an empty or error screen, print [good screens](references/good-screens.md) in that same command and build to its section. Still build every state (empty, loading, error, saved; hover, press and focus), look at it in the real page in light and dark, and fix what looks off; a small harness that renders the component with sample data will do when the app cannot run. Never hand over a screen you have not seen without trying the sandbox flags in [Look at it](#look-at-it).

**It belongs to this product.** A page looks machine-made when the reader has seen it before, or when it could carry any other product's name. Before the markup, write one line in your notes: what only this product has on this screen (its real objects, its words, its mark, the way it already shows them) and where that shows. On a small surface one such touch is enough, such as the product's own mark or its own way of drawing an avatar; it replaces something generic and never adds a decoration or sample content. Every screen, a log-in or an error page included, also says in plain words what it is and what to do next: a plain screen that is clear beats a handsome one that leaves the reader guessing.

One misplaced element sinks a whole screen. Lay out by these rules while writing the markup, and check them again in every picture, phone included:

- **A card holds rows, never the names of its columns.** Column names such as "In app" and "Email" go above the card, on the same line as the group's description, each centred over its own column of switches.
- **One size per kind of control**, and dividers inset equally on both sides.
- **The main button ends the form it submits**, under the last field and in the same column, not under a preview or across the page. It is the widest and strongest button there.
- **On a phone the list or form comes first and is never cut off.** A preview goes below it, not away; a sticky footer never covers content.
- **In a list, the strongest text is what differs between rows,** not the phrase they share. Unread rows are plainly heavier than read ones.
- **A preview stays quiet, and only where it helps.** A short form needs no panel beside it. A preview shows what the user typed, and plain placeholder shapes for the rest. A real paper, person or post used as sample content pulls the eye from the form; so do instructions, a list of features, or more than one or two kinds of thing.
- **Nothing is clipped:** initials in overlapping avatars, titles on a phone, a preview behind a button bar.
- **A second action sits beside the main button** and is quieter: never wider or heavier, in the product's usual link or outline style, keeping its arrow if it had one, and never red unless it destroys something. No box inside a box.

When the user's taste profile exists (`$TASTE_PROFILE`, default `~/.agents/taste-profile.md`), read it in step 1; it outranks every default here.

**Never use:** small uppercase letter-spaced labels anywhere (above the `h1`, above sections, as kickers); pill badges; gradient text, buttons or backgrounds; glows and resting shadows; frosted nav; three identical icon cards; everything centred; an accent-styled word in a headline; 01/02/03 numbering; wave dividers; emoji or icons in tinted squares. [Direction](references/direction.md) has the reasoning if you need it.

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
