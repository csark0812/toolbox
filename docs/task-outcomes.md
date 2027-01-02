# Task outcomes

<!-- source-of-truth: how every Claude Code task is recorded, with the toolbox skills it used, missed or failed to load, and how it turned out. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/lib/skill-usage/tasks.mjs,scripts/lib/skill-usage/recorder.mjs,scripts/lib/skill-usage/fingerprints.mjs,scripts/lib/design/build.mjs,hooks/hooks.json -->

[Skill usage](skill-usage.md) counts skill calls. This log ties each call to the task it was part of and to how that task ended, and it keeps the tasks that used no skill, because a success rate means nothing without them.

A task runs from one request to the next. Notifications and CI events in between belong to it. A brief from another agent starts one too, marked `from: agent`. So does a request from a program that runs `claude -p`, such as the PostPrint dock, marked `from: script`. Its text mixes the request with the program's own instructions, so it is not matched against skills, and a call that used no tool is left out. Bench runs, and sessions that start in a temp folder, are left out.

## Questions it answers

| Question                             | Compare                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Does a skill help?                   | Tasks in `matched_skills` for it that loaded it, against those that did not (`missed_skills`)       |
| Should two skills be one?            | How often both are in `skills`, as a share of the tasks of each. `path` gives the order             |
| Is a skill called when it should be? | `missed_skills`, `asked_after` (the user typed it next) and `unlisted_skills` (Claude never saw it) |
| Is it called too late?               | `calls_before_skill`, `edits_before_skill`                                                          |
| Did a change to a skill help?        | The same outcomes by `skill_versions`, such as `tdd@1a2b3c4d`                                       |
| What does it cost?                   | `total_tokens`, `subagent_tokens`, `tool_calls`, `minutes`                                          |
| Does it fail to load?                | `failed_skills`                                                                                     |
| Did design work please the user?     | [Design outcomes](design-outcomes.md), joined by `session_hash`                                     |
| What went wrong, in words?           | [Feedback](feedback.md), joined by `session_hash`                                                   |

A task that matches a skill and skipped it is not a perfect control: Claude may skip a skill because the task looked easy. Treat a gap as a reason to run the [skill bench](skill-bench.md), not as proof.

## What a row holds

Sent as `toolbox_task`, with the common properties of the [shared PostHog project](skill-usage.md#shared-posthog-project). A row is sent again when more is known, such as the user's reply. Keep the row with the newest `sent_at` for each `task_id`, as the `toolbox_tasks` view does.

| Group   | Properties                                                                                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Task    | `task_id`, `task_index`, `sent_at`, `from`, `source`, `prompt_words`, `model`, `backfilled`                                                                                                            |
| Skills  | `skills` (in the order they loaded), `path`, `typed_skill`, `subagent_skills`, `failed_skills`, `other_skills` (a count), `skill_versions`                                                             |
| Misses  | `matched_skills`, `missed_skills`, `unlisted_skills`, `asked_after`, `calls_before_skill`, `edits_before_skill`                                                                                        |
| Effort  | `tool_calls`, `tool_errors`, `denials`, `subagents`, `minutes`, `output_tokens`, `total_tokens`, `subagent_tokens`, `files_edited`                                                                     |
| Outcome | `tests_run`, `tests_failed`, `last_test_passed`, `commits`, `reverts`, `pr_created`, `interrupted`, `compacted`, `reaction` (`correction`, `repeat`, `accept`, `new-topic` or `none`), `reply_minutes` |

`reaction` is a guess from the next message: `accept` starts with praise or a go-ahead, and `repeat` shares at least 60% of the words of the longer of the two messages. In rows sent by toolbox 03e585f and earlier (`tool_version`), a short follow-up to a long request also counted as `repeat`, and so as a bad outcome. Do not compare `repeat` or bad rates across that change.

`toolbox_task_kept` follows 7 and 30 days after a task with commits: `task_id`, `skills`, `matched_skills`, `day`, `kept_share` and `result` (`kept` at 80% or more of its code lines on the default branch, `changed`, or `gone` under 20%).

No prompt, reply, command, path or project name is sent. On this machine, `~/.toolbox/skill-analytics/tasks.jsonl` also holds the working directory and hashes of committed lines. `DO_NOT_TRACK=1` or `TOOLBOX_TELEMETRY=0` stops all sending and keeps the local file.

## When it runs

- `Stop` and `SessionEnd` read the transcript from the last two tasks on, so a long session costs little.
- `SessionStart` makes the `kept` checks.
- In a cloud session, the agent can run outside the container that runs the hooks, and there is no transcript. There, each prompt and tool call is recorded from its hook into `task-sessions/` and read the same way. These rows have `source: hooks` and no tokens, model or skill versions. Work whose request no hook saw, because the plugin loaded late or the first prompt was a system notice, is still a task, marked `from: unknown`. The recording holds prompts, commands, and the output of test runs and failed calls. It stays in the container and is deleted after a month.
- `node scripts/skill-usage.mjs tasks --all` goes through every transcript still on the machine, once.
- A forked or resumed session holds copies of earlier tasks, some cut short. A copy that holds less than the logged one is dropped, and `--all` sends one row per task.

## Limits

- `reaction` is a keyword guess. Most replies are `new-topic`, including requests for small changes to the work, so read it with the other outcomes.
- `matched_skills` uses the same keyword [fingerprints](skill-usage.md#missed-triggers), which cover four skills. The others have no comparison group.
- A test run hidden by a pipe counts as failed only when its last lines say so.
- `reaction` judges the task right before the reply. When an agent's brief came in between, it judges that.
- Commits come from the folder's own git log, so a commit someone else makes in the same checkout during a task counts as the task's.
- A send that fails is not repeated until the row changes. `--all` tries each row twice.
- `kept` needs the clone that made the commit, so a cloud session has none.
- A cloud call that fails as `Unknown skill` fires no hook, so it is not in `failed_skills` there.
