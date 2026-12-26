---
name: feedback
description: Record what the user disliked about the agent's work, list past lessons, or delete one.
disable-model-invocation: true
---

# Feedback

<!-- source-of-truth: typed recording, listing and deleting of user feedback on agent work. -->
<!-- doc-meta: owner=eng -->

Turn the user's complaint into one lesson that later sessions can follow.

The script is `scripts/feedback.mjs` in the toolbox folder, next to this skill's folder. If it is not there (skills copied without the plugin), say that feedback cannot be recorded and stop.

## Record

1. Take what the user disliked from their message or from this session. If neither says, ask one question: "What should I have done differently?"
2. Choose the kind: `wrong-result`, `misread-ask`, `false-done`, `missed` (a review, test or check should have caught it), `scope`, `design`, `stuck` or `other`.
3. Write the lesson as one general sentence that says what to do next time. "Open the page on a phone width before saying it is done", not "the page was bad". Leave out code, names, links and private details.
4. Run it, with only the flags that apply:

```bash
node <toolbox>/scripts/feedback.mjs record --source manual --kind <kind> --skill <slug> --lesson "<lesson>"
```

- `--skill` when one toolbox skill should have prevented it. Its lessons show up each time that skill loads. Without it, the lesson shows at the start of every session.
- `--everywhere` when the lesson is not about this project only.
- `--share` only when the user says the lesson's words may go to PostHog. Otherwise only the categories go.

5. Tell the user the lesson as recorded, and where it went, in one or two lines. Fix the problem itself only if they ask.

## List or delete

`feedback.mjs list` prints every lesson with its id. `feedback.mjs forget <id>` deletes one from this machine; it cannot recall an event already sent to PostHog.
