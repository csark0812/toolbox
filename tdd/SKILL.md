---
name: tdd
description: Load first, before reading code, to add or change behaviour with rules, limits or formats, even when tests are never mentioned. Not bugs, refactors or styling.
---

# Test-Driven Development

<!-- source-of-truth: tests that notice when a rule a change added is later broken, written first at public functions and commands. -->
<!-- doc-meta: owner=eng -->

## Entry gate

Use this for new or changed behaviour. Write the code as you normally would. This skill is about the tests you leave behind: someone should not be able to break a rule you added without a test failing.

- The repository's own rules win.
- When the request is open, pick a reasonable reading and go on. Ask first only when the choice can't be undone or is a product decision, or when the user wants to agree on what gets tested. Then name the public functions and commands, and wait.
- Refuse only the input the request refuses.
- A bug in code yours calls that makes the new behaviour wrong gets its own test and fix. Report other bugs without fixing them.

## Steps

1. Write the tests first, at the public functions and commands the request names, and run them once to see them fail. Then write the code.
2. Give each rule its own named test, with an expected value worked out by hand from the request, not from the code. Don't mock the repository's own modules.
3. Test both sides of every limit (last allowed, first refused), ties in every sort, each option left out, and old behaviour that must stay the same. For sums, dates and constants, use an example far enough out that a slightly wrong number shows: many days, several items, a month end.
4. If the request adds or changes a command, spawn it in a test and check its output, its exit code and any file it saves.
5. Before you finish, list the bugs a later edit could bring into this code: each condition flipped or off by one, each constant slightly wrong, each sort reversed or its tie ignored, a rule applied in the wrong order, one entry point skipped, a value saved or printed in the wrong place. For each, name the test that would fail. Where you can't, add the test, or delete the code if nothing needs it.
6. Update the docs that list what you changed. In the reply, name any reading you chose where the request was open. Name the test command you ran after your last edit, with its result.
