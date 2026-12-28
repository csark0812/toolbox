# Design outcomes

<!-- source-of-truth: how design work done with taste and swatches is tracked, from the first load to whether it lasted. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/design.mjs,scripts/lib/design/**,swatches/scripts/record.mjs,hooks/hooks.json -->

[Skill usage](skill-usage.md) counts how often a skill loads. The design log says how the work went: which of `taste` and `swatches` led to the other, how each round of options ended, whether the pick was built, what the user said next, and whether the result was still there weeks later.

Events of one piece of design work share a `design_id`. A session has one at a time. A new one starts after three days without an event, or when a design skill loads again after its earlier work was committed. Work in another session of the same project within 14 days is linked through `follows_design_id`, never merged, because two sessions may be about different screens.

## Stages

Hooks and the skills' own scripts log every stage. Only `answered` and `closed` need Claude to run a command, and a hook reminds Claude to record an answer when the user replies to options.

| Stage      | Logged when                                                   | Own properties                                                                              |
| ---------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `started`  | `taste` or `swatches` loads                                   | `trigger` (`agent` or `slash`), `repeat`                                                    |
| `shown`    | `sheet.mjs` put options side by side                          | `round`, `run` (reruns within the round), `options`, `sets`, `warnings`, `in_app`, `motion` |
| `replied`  | The user's first message after options were shown             | `round`, `waited` (minutes)                                                                 |
| `answered` | `record.mjs add` recorded the answer                          | `round`, `mode`, `outcome`, `axis`, `options`, `position`, `by`, `strength`, `streak`       |
| `looked`   | Taste's camera, `look.mjs`, photographed a page               | `run`, `fails`, `warnings`, `in_app`, `motion`                                              |
| `built`    | A commit in the session changed interface files               | `file_count`, `line_count`                                                                  |
| `reacted`  | The user's first message after `looked` or `built`            | `reaction` (`correction`, `accept` or `new-topic`), `after`                                 |
| `kept`     | 7 and 30 days after the last build, at the next session start | `day`, `kept_share`, `result` (`kept` at 80% or more, `changed`, `gone` under 20%)          |
| `closed`   | `record.mjs retro` wrote the retro                            | `rounds`, `nones`                                                                           |

`outcome` is `picked` (one option as shown), `changed` (an option with changes, or a mix), `none`, or `other` (the user asked for something not shown). `axis` lists what the user objected to: `layout`, `type`, `colour`, `spacing`, `density`, `motion`, `copy`, `content`, `generic`, `alike`, `broken`, `other`. `position` is the place of a plainly picked option, 1 for A.

## What is stored and sent

Events are lines in `~/.toolbox/skill-analytics/design.jsonl` (`TOOLBOX_ANALYTICS_DIR` moves it). `node scripts/design.mjs list` prints each piece of work on this machine.

Each event is also sent to the shared [PostHog project](skill-usage.md#shared-posthog-project) as `toolbox_design`, with the common properties listed there, its own properties above, and:

| Property                         | Value                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `design_id`, `follows_design_id` | Random ids                                                                                                                           |
| `skill`, `skills`, `path`        | The skill this event belongs to, the design skills so far in the order they joined, and the same as text (`taste > swatches`)        |
| `pick_outcome`                   | How the newest round ended; `unrecorded` when options were shown and no answer was logged, `no-options` when none were shown         |
| `seq`, `minutes`                 | Place in the piece of work, and minutes since it began                                                                               |
| `backfilled`                     | True for picks copied from a pick log older than this one. Their date is right and their time is not                                 |
| `reason`, `keep`, `drop`         | On `answered` only: the recorded words, redacted like a lesson, and null unless [sharing is on](feedback.md#what-is-stored-and-sent) |

The project, file names, line hashes and the pick as written stay on the machine. `DO_NOT_TRACK=1` or `TOOLBOX_TELEMETRY=0` stops all sending and keeps the local file.

## Limits

- `kept` needs the clone that made the commit, and one that has fetched since the check was due. A cloud session's container is gone by then, so its builds have no `kept` event.
- A moved or renamed file counts as `gone`, and so does work that was never merged.
- `built` sees only commits Claude makes in the session. `reacted` is a keyword guess, as in [feedback](feedback.md).
- A copy of a skill installed without the toolbox plugin logs nothing.
