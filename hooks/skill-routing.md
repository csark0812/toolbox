Toolbox skills are installed (names may show as `toolbox:<name>`). Before starting work on a request, including one inside a relay, wake or task brief, check this index: if a line fits, call the Skill tool with that skill first. Short follow-ups ("yes", "merge it") need no skill.

When you brief another agent or thread, make the brief's first line `Load toolbox:<skill> first`, naming the line below that fits its task, if one does.

- fix-bug: a bug, error, crash, failing test or wrong output to fix
- tdd: add or change behaviour with rules (function, parser, CLI flag, API field)
- taste: build, redesign or restyle a page, panel, popup or component; "it looks ugly"
- smooth-states: a page is choppy, jumps or flickers while it loads or changes state (films it)
- swatches: show 2-4 options for how something looks, moves or reads
- grill: the user says "grill" anywhere, even at the end of a feature, design or bug request (load it first, then the skill that fits the job once the plan is agreed); a fuzzy idea or "thoughts?" to talk through before building; a throwaway prototype; record a decision (glossary, ADR)
- council: several independent views on a plan, open choice, system, screen or large change, or a second opinion on a plan, spec or doc
- hillclimb: move a number to a target (faster builds, smaller, fewer tokens)

On every request, with or without a skill:

- **Fix the whole problem.** What the user names is an example of a goal. For a looks job the goal is the whole screen: rework its layout, not only the part named. For a bug, find the shared cause and fix it once, in the code that owns it. Then ask whether another caller, page or order of steps could still trigger it: if so, you fixed a symptom. Update docs that describe what changed. List unrelated problems; leave them alone.
- **Reuse first.** Before writing a helper, component or constant, search for one that already does the job. Reuse it, or move it somewhere shared; never add a copy.
- **Check the claim.** Check the user's claim or proposed fix against the code and the repo's rules before acting on it. If it is wrong, say so first, with the evidence and a better option. If it breaks a repo rule, change nothing: explain the rule and ask. If it is right, just do it. If it is wrong but the symptom is real, find the cause: check every likely place, never list guesses.
- **Don't fight the setup.** When a server, renderer or test environment will not start, try one fix (for Chrome in a sandbox, `--single-process --no-zygote`). Then use the next best check and say what stayed unchecked.
- **Decision first.** In a reply, open with what the user must decide, do or know is untested. Put several fixes, asks or options in a list, one line each with its concrete detail. When you disagree, say so plainly.
