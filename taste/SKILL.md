---
name: taste
description: Load before writing markup to build, redesign or restyle a page, screen, panel, popup or component, or when the user calls a design ugly. Not a single CSS bug.
---

# Taste

<!-- source-of-truth: what makes a screen good, how to build one from that, and the screenshot look-and-fix loop. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=taste/scripts/** -->

A screen is good when the person gets what they opened it for at a glance, and could not mistake it for another product. The six principles below follow from how people look at a screen. User instructions, the project's brand and its design system outrank them.

## Principles

1. **A person opens a screen with a question.** Decide what to show before how it looks: the wrong information, well set, is still the wrong screen. The answer comes first and largest. Leave out any fact that would not change what they think or do next.
2. **People trust the thing, not words about the thing.** Show the real object, large: the person's own note, the members' faces, the paper's picture, the whole list, the page being edited. Names and titles appear in full. When there is no real picture, leave it out; never fill the gap with grey boxes, or with bars and charts that repeat a number.
3. **Every mark costs attention.** Take each sentence, label, line, badge and icon and ask what the reader loses without it. If nothing, delete it: intros, hints, reassurance, a count said twice, a line that describes the screen. Cut words about the content, never the content. What stays is a plain, complete phrase ("Filled 42 min ago", not "42 min"), with no slogan, joke or persona.
4. **Size and closeness are read before words.** The most important thing is the largest and gets the most space; equal things look equal; everything about one subject sits together. If the page is an even grey when you squint, nothing leads. The one action you want is the strongest and sits beside what it acts on. A button whose label alone does not say what happens is the wrong button.
5. **What people have seen before, they forget.** Find what only this product has (its objects, its words, its way of drawing them) and let it shape the layout, not decorate it. If another product's name would fit on the screen, it is not done. In an existing product, that means its own components and tokens, used with nerve.
6. **Nobody can judge a screen from its code, and you cannot guess what the user likes.** Look at pictures, and let the user choose between real ones.

## Build it

1. Read the project in one go: the screen, its siblings, the design system, the real data, and the user's taste profile when it exists (`$TASTE_PROFILE`, default `~/.agents/taste-profile.md`), which outranks the principles.
2. Write four lines in your notes before any markup: who opens this and what they ask; the answer, in one line, using the real data; what they do next; what only this product has here.
3. **If the layout is open and the user can answer, stop and let them pick.** Load the `swatches` skill and show two or three first screens that answer the question in different ways, not in different colours. Build the pick and keep every part they named. Skip this when they described the layout, asked you to just build it, or want one part changed. When nobody can answer, choose one and name the others in the reply.
4. Build it whole: empty, loading, error and saved states, hover and focus, text contrast of 4.5:1. The phone is its own arrangement with the answer still first, not a squeezed desktop. Keep every fact and link the old screen had unless principle 1 rules it out, and say which you dropped. Never invent facts, customers or numbers.

## Look at it

```bash
node <skill>/scripts/look.mjs <project-folder-or-html-file-or-url>
```

It photographs the page at 390 and 1440px (set `CHROME_PATH` if Chrome is not found), prints FAIL and WARN lines, and the path of one sheet. Open the sheet and judge the picture, not the code:

- In five seconds, what does it say? If that is not the answer from your notes, change the layout, not the styling.
- Read every piece of text on it, one at a time, and apply principle 3. Expect to delete some.
- What is the weakest part? Fix it, with every FAIL, in one pass.

Then run it again and open the new sheet. For motion, add `--motion` and open that sheet too; for an app that moves, `motion-probe.mjs <url>` measures jumps and frame cost. If Chrome will not start, try `CHROME_ARGS="--single-process --no-zygote"` once, then say the screen is unverified. In a git repository the pictures stay inside `.git/`; elsewhere delete `.taste/`.

## Reply

Say what the screen now answers first, and what only this product has on it. List what you removed, anything you invented or drew as a stand-in, and the weakest part that remains. Name the widths you looked at and the final FAIL and WARN counts, from a run after your last edit. See [output-schema.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/v2/output-schema.md) § Work reports.
