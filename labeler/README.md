# Taste labeler

<!-- source-of-truth: the page a person uses to pick between two versions of code, a screen, its wording or a reply, and how its picks reach the skills. -->
<!-- doc-meta: owner=eng -->

One private Claude artifact holds a queue of pairs. The person picks the better side, clearly or slightly, taps a reason if they like, and the pick saves itself. New pairs can be added at any time without changing the page.

This repository holds only the page. Pairs, keys and picks can show private code, so they stay in the artifact's database and in a private repository, never here.

## Set it up

1. Publish `index.html` as a private artifact and declare the capability `{ "db": {} }`.
2. Write one document per pair to `pairs/<id>`. The id and the text must not say what the pair tests or where a side came from; keep that in a key file outside the artifact.

```json
{
  "kind": "code",
  "set": "code1",
  "order": 100,
  "task": "Show a member's initials when they have no photo",
  "about": "Two other files already work out initials their own way.",
  "a": {
    "files": [{ "name": "utils/initials.ts", "lang": "typescript", "code": "…", "diff": false }]
  },
  "b": { "files": [] }
}
```

3. Put the pair in line with `queue/<id>`, holding only its `kind` and `order`. Write it after the pair. The page follows `queue` and loads one pair at a time, because a collection full of pictures is too large to load whole: the page then gets part of it and misses the newest pairs.

A design pair has `"kind": "design"` and `"shots": ["shots/1a-desktop.jpg"]` on each side, with the pictures published beside the page. End each name in `-desktop`, `-phone` or `-desktop-dark`: the page shows one view at a time. With `"diff": true`, each line of `code` starts with `+`, `-` or a space.

To let the person choose what gets built, add `"pick": true` to a design pair. It takes an optional third side `"c"`, and each side can carry `"idea"`, one line on what the design puts first. The buttons are then `A`, `B`, `C` and `None`, and `choice` holds that letter or `none`.

A pair about how Claude writes to the person has `"kind": "reply"` and `"text"` on each side. The text may use paragraphs, lines that start with `- `, `**bold**` and `` `code` ``.

A pair about wording has `"kind": "copy"` and one picture on each side. Take both pictures of the same design, so only the words differ.

A pair about motion has `"kind": "motion"`. Each side holds `"live": "<page id>"` and `"size": [width, height]`. The page itself, one HTML file with everything inside it, goes in `pages/<page id>` as `{ "html": "…" }` (a document holds at most 256 KB). It runs in a sandboxed frame, scaled to its column, with Play again and Full size. Keep both sides the same when still, so only the motion is judged, and make the motions plainly different. If the moment needs a tap, let the page play it by itself until the person takes over.

Give the person something worth judging. For a design, name the situation in `task` (who is looking, and what they need right now), and make the two sides plainly different: layout, what each shows first, and look. Pairs that change one small detail look the same and get ties. Rounds of about six are enough. Give desktop and phone a pair each, and leave dark mode out unless its colours are the question. For a phone pair whose pictures sit in the document as data URIs, add `"view": "phone"` to show the sides next to each other.

## Read the picks

`picks/<id>` holds `choice` (`A` or `B` clearly, `a` or `b` slightly, `=` the same), `neither` (true when neither is good enough), `reasons`, `note`, `marks` and `at`. Each mark is a spot the person tapped as wrong: `side`, `x` and `y` in percent of the picture, and an optional `note`. With whole designs, the marks and notes say what decided a pick.

On a phone the note stays at the top, over the pairs and the opened pictures, and a tap or a scroll elsewhere leaves it in use, so the person can look around while they type or dictate. Keep it outside `main`: a text box that scrolls out of sight stops dictation.

## From picks to skills

1. A clear pick with a reason is a lead. Test the same choice in a second pair with different code before writing a rule.
2. When two or more picks agree and none disagrees clearly, write the rule in the skill that owns it, and add it to `rules/<id>` with `text`, `evidence` and `status`, so it shows under Learned.
3. Check the rule on pairs the person has not seen. A rule that a later pick contradicts comes out.

Slight picks and ties say the choice matters little: leave it out of the skills rather than spend tokens on it.
