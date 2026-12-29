# Feedback loop

<!-- source-of-truth: how toolbox notices, records, replays and sends feedback on agent work. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/feedback.mjs,scripts/lib/feedback/**,hooks/hooks.json,lessons/SKILL.md -->

When the agent does something the user dislikes, the Claude Code plugin notices, has Claude write one lesson, shows that lesson to later sessions and counts it in PostHog.

In short:

- **What you do:** nothing. Complain as usual, or type `/toolbox:lessons` to record something yourself.
- **What you see:** one line saying which lesson was recorded. Later sessions on the same machine follow it.
- **What changes a skill:** never this loop. When a problem repeats, [skill evolution](skill-evolution.md) tests a change, and a person approves it.
- **How to turn it off:** `TOOLBOX_FEEDBACK=0`.

## What it notices

| Signal                    | When                                                                                            | What Claude is told                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Correction (`auto`)       | A message after the first reads like a complaint, such as "still broken" or "I don't like this" | Do what they ask, then record a lesson. On the second one in a session, also offer to record more |
| Repeated failure (`auto`) | One Bash command fails 3 times with the same output, ignoring numbers                           | Stop repeating it, and record what was wrong with the attempts                                    |
| Missed earlier (`latent`) | The user says a check should have caught it, or `fix-bug` loads                                 | Trace the defect to the change that introduced it, and name the skill that let it through         |
| Asked for (`manual`)      | The user types `/toolbox:lessons` or says "record feedback"                                     | Record it, asking only if they have not said what was wrong                                       |

Detection is by English keywords, so it misses some complaints and flags some messages that are not. A flag only adds a short note; Claude decides whether it was a correction. Messages from other agents, pasted text and benchmark sessions are ignored. A failure hidden by a pipe such as `| tail` is not seen, because the command then succeeds.

## How later sessions learn

- A lesson tied to a skill is shown when that skill loads. A lesson tied to none is shown at session start.
- A lesson follows its skill when the skill is renamed.
- At most 5 lessons are shown each time. Near-identical lessons count as one, and the most repeated come first.
- A lesson applies to the project it came from, across its worktrees, unless it was recorded with `--everywhere`.
- Nothing is added to a session that has no lessons and no signals.

Lessons stay on one machine. A cloud session starts with none and its own are lost when its container goes, so what it learns outlives it only in PostHog. Feedback never edits a skill: a repeated lesson is a reason to change one through [skill evolution](skill-evolution.md).

## Commands

`npm run feedback -- <command>`, or `node scripts/feedback.mjs <command>`:

| Command       | What it does                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `record`      | `--kind` (required), `--source` (default `manual`), `--skill`, `--lesson`, `--everywhere`, `--share` |
| `list`        | Every lesson with its id                                                                             |
| `forget <id>` | Deletes one from this machine. An event already sent stays in PostHog                                |
| `hook`        | Handles one Claude Code hook input on stdin                                                          |

Kinds: `wrong-result`, `misread-ask`, `false-done`, `missed`, `scope`, `design`, `stuck`, `other`.

## What is stored and sent

Entries are lines in `~/.toolbox/skill-analytics/feedback.jsonl` (`TOOLBOX_ANALYTICS_DIR` moves it). A lesson is one line of at most 240 characters, with links, email addresses, home paths and long tokens removed. The user's own message is never stored.

Each entry is also sent to the shared [PostHog project](skill-usage.md#shared-posthog-project) as `toolbox_feedback`, with the common properties listed there and:

| Property               | Value                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `stage`                | `detected` (a hook saw a signal) or `recorded` (Claude or the user confirmed it). Count them separately |
| `source`, `kind`       | As above. A detected correction has the kind `correction`                                               |
| `skill`, `skills_used` | The skill at fault, and the toolbox skills loaded so far in the session                                 |
| `scope`, `feedback_id` | `project` or `all`, and a random id. The project's name is never sent                                   |
| `has_lesson`, `lesson` | Whether there is a lesson; its words only when sharing is on, and otherwise null                        |

The lesson's words describe private work, so sharing them is off by default. Set `TOOLBOX_FEEDBACK_SHARE=1` to send them, and the words recorded with a [design pick](design-outcomes.md#what-is-stored-and-sent), from a machine or cloud environment, or pass `--share` for one record. `TOOLBOX_FEEDBACK=0` turns the hooks off. `DO_NOT_TRACK=1` or `TOOLBOX_TELEMETRY=0` stops all sending and keeps the local file.
