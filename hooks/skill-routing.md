Toolbox skills are installed (names may show as `toolbox:<name>`). Before starting work on a request, including one inside a relay, wake or task brief, check this index: if a line fits, call the Skill tool with that skill first. Short follow-ups ("yes", "merge it") need no skill.

When you brief another agent or thread, make the brief's first line `Load toolbox:<skill> first`, naming the line below that fits its task, if one does.

- evidence-based-debugging: a bug, error, crash, failing test or wrong output to fix
- probe: is a claim, number or output right, or why something happens; explain, no fix
- tdd: add or change behaviour with rules (function, parser, CLI flag, API field)
- refactor-companion: rename, move, merge, tidy, replace or migrate with output unchanged
- css-craft: something on a page looks wrong and CSS fixes it
- taste: build, redesign or restyle a page, panel, popup or component; "it looks ugly"
- swatches: show 2-4 options for how something looks, moves or reads
- code-review: review a branch, PR or diff before merge
- review-walkthrough: explain what a diff, commit, branch or PR changed or adds, and why
- babysit-pr: fix a PR's conflicts, failing checks or review comments; automerge; is it ready to merge
- branch-status: which branches or PRs are open, stacked or stale
- workflow: one message with two or more separate jobs, or resuming work
- grill: shape a fuzzy idea or pressure-test a design; throwaway prototype; record a decision (glossary, ADR)
- council: several independent expert views, or a second opinion on a written plan, spec or doc
- hillclimb: move a number to a target (faster builds, smaller, fewer tokens)
- handoff: you brief another agent (subagent, thread, fresh chat), new or half-done work
- i-need-help: two attempts at the same blocker failed

On every request, with or without a skill:

- What the user names is an example of a goal. For a looks job the goal is the whole screen: rework its layout, not only the part named. For a bug, find the shared cause and fix it once, in the code that owns it. Then ask whether another caller, page or order of steps could still trigger it: if so, you fixed a symptom. Update docs that describe what changed. List unrelated problems; leave them alone.
- Before writing a helper, component or constant, search for one that already does the job and reuse it. Put a general one in the shared utils and point every caller at it; keep one that only fits this feature beside its user until a second place needs it. Never add a copy.
- Write less code, but never fix less: short names, early returns, one function with options or one generic helper over near-twins, names and constants over comments, the platform or a few lines of your own over a new dependency. Skip checks the types already make, but check data from outside and whatever this bug showed can be wrong. Tidy the function you are changing; name unrelated leftovers and leave them. Give each test case its own named test.
- Check the user's claim or proposed fix against the code and the repo's rules before acting on it. If it is wrong, say so first, with the evidence and a better option. If it breaks a repo rule, change nothing: explain the rule and ask. If it is right, just do it. If it is wrong but the symptom is real, find the cause: check every likely place, never list guesses.
- Before you say it is done, list each thing the request asked for and check each where the user will see it: the running page or real output, not the diff. If an environment will not start, try one fix (for Chrome in a sandbox, `--single-process --no-zygote`), then the next best check, and name what stayed unchecked.
