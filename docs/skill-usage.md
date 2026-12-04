# Skill usage analytics

<!-- source-of-truth: how real Claude Code skill use is archived, measured and reported. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/skill-usage.mjs,scripts/lib/skill-usage/**,hooks/hooks.json,.claude-plugin/plugin.json -->

The skill bench measures skills on frozen tasks. This tool measures them in real work: why each toolbox skill was called, whether it was the right skill, whether it worked, and which requests should have called a skill but did not. It reads Claude Code transcripts, including subagent transcripts, and an optional live event log written by Claude Code hooks. Codex sessions are out of scope.

The report is advisory. It shows which episodes to read. Change a skill only through [skill evolution](skill-evolution.md) and the [skill bench](skill-bench.md).

## Commands

| Command                                         | What it does                                                                                                                                                |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run usage:archive`                         | Copy new skill episodes and missed-trigger candidates out of `~/.claude/projects`                                                                           |
| `npm run usage:judge -- --limit 20 --missed 10` | Judge a sample of new episodes and candidates with Opus in a sealed workspace (uses your Claude subscription). Add `--skill <slug>` to judge one skill only |
| `npm run usage:report`                          | Write `report.md` and `report.json`                                                                                                                         |
| `npm run usage`                                 | All three, in order                                                                                                                                         |
| `node scripts/skill-usage.mjs event --hook`     | Log one skill event from a Claude Code hook input on stdin. Hooks call it; you do not run it by hand                                                        |

Run `usage:archive` at least every few weeks. Claude Code deletes transcripts after 30 days by default, and only archived episodes survive. A `SessionEnd` hook can archive each session as it ends:

```json
{
  "hooks": {
    "SessionEnd": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs archive --hook",
            "async": true
          }
        ]
      }
    ]
  }
}
```

## Claude Code plugin

This repository is also a Claude Code plugin (`.claude-plugin/plugin.json`). The plugin carries every toolbox skill and the hooks below (`hooks/hooks.json`), so one install replaces both the `npx skills add` copy and hand-added hooks. This repository also holds the `csark0812` marketplace (`.claude-plugin/marketplace.json`). See [claude-plugin.md](claude-plugin.md) for other agents, work computers and moving from hand-added hooks:

```bash
claude plugin marketplace add csark0812/toolbox
claude plugin install toolbox@csark0812
```

Plugin skills are named `toolbox:<skill>`. Every analytics path strips that prefix, so plugin and clone calls count as the same skill. Hooks run from the plugin cache, which has no `node_modules`; they use only Node built-ins. `judge` and `report` still need a clone with `npm ci`.

While moving from hand-added hooks to the plugin, both can be installed. A hook that runs from a clone does nothing when `enabledPlugins` in `~/.claude/settings.json` turns on `toolbox@<marketplace>`, so no event is counted twice. Remove the hand-added hooks once the plugin works.

## Live event log

Transcripts are rich but late: an archive run reads them after the fact, and Claude Code deletes them after 30 days. The event log counts every call as it happens. The plugin installs these hooks. Without the plugin, add them to `~/.claude/settings.json`, with `<toolbox>` replaced by this clone's path:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Skill",
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs event --hook",
            "async": true
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Skill",
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs event --hook",
            "async": true
          }
        ]
      }
    ],
    "PostToolUseFailure": [
      {
        "matcher": "Skill",
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs event --hook",
            "async": true
          }
        ]
      }
    ],
    "UserPromptExpansion": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs event --hook",
            "async": true
          }
        ]
      }
    ],
    "SubagentStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node <toolbox>/scripts/skill-usage.mjs event --hook",
            "async": true
          }
        ]
      }
    ]
  }
}
```

| Hook                                    | Event                         | What it adds                                                                         |
| --------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------ |
| `PreToolUse` / `PostToolUse` on `Skill` | `skill-start`, `skill-loaded` | Every Skill tool call, in the main session or a subagent (`agentId`, `agentType`)    |
| `PostToolUseFailure` on `Skill`         | `skill-failed`                | A skill that did not load (unknown name, denied)                                     |
| `UserPromptExpansion`                   | `slash`                       | A typed `/skill`. The Skill tool does not run for these, so `PreToolUse` misses them |
| `SubagentStart`                         | `subagent-start`              | How many subagents ran, for a denominator                                            |

Each event holds names, ids, timings and the working directory. It holds no prompt text, skill args or replies. The report's "Live skill calls" section counts calls by origin and shows how many tool calls also reached the transcript archive (joined by `tool_use_id`). Payloads captured from Claude Code 2.1.336 are the test fixtures in `agent-suites/fixtures/skill-usage/hooks/`.

### Shared PostHog project

The `event --hook` command also sends each toolbox skill call to the shared "AI Tooling" PostHog project (US cloud), where Skeleton sends its own events. One event, `toolbox_skill_call`, with these properties:

| Property                                           | Value                                                                      |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| `tool`, `tool_version`                             | `toolbox` and the short commit of this clone or plugin copy                |
| `client`, `install`                                | `claude-code`, and `plugin` or `clone`                                     |
| `skill`                                            | A toolbox skill name. Calls to other skills are never sent                 |
| `kind`                                             | `start` (Skill tool), `slash` (typed), `failed` (did not load)             |
| `origin`, `agent_type`                             | `main`, `subagent` or `slash`, and the subagent type                       |
| `session_hash`                                     | First 16 hex characters of sha256 of the session id, as Skeleton hashes it |
| `$geoip_disable`, `$process_person_profile`, `$ip` | `true`, `false`, `null`: no location, no person profile, no IP             |

### Session summaries

A `SessionEnd` hook (`session --hook`, installed by the plugin) sums each finished session and writes one line to `sessions.jsonl`. It also sends one `claude_session` event to the same PostHog project. The event answers "does Skeleton cut token spend": Skeleton's `skeleton_command` events carry the same `session_hash`, so the two join.

| Property                                                                                      | Value                                                                                 |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `input_tokens`, `output_tokens`, `cache_read_tokens`, `cache_creation_tokens`, `total_tokens` | Tokens for the main session and its subagents, counted once per API response          |
| `requests`, `prompts`, `subagents`, `duration_s`                                              | API responses, typed prompts, subagent transcripts, first-to-last record time         |
| `model`, `client_version`, `end_reason`                                                       | The model with the most output tokens, the Claude Code version, why the session ended |
| `toolbox_skill_calls`                                                                         | Toolbox Skill tool calls                                                              |
| `skeleton_calls`, `skeleton_context_calls`                                                    | Bash commands that ran the Skeleton CLI, and those that ran `skeleton context`        |
| `skeleton_repo`                                                                               | Whether the working directory is inside a repository with a `skeleton.toml`           |

The same rules apply as for skill calls: no prompts, commands, paths or repository names leave the machine, and the same switches turn it off. Claude Code's own OpenTelemetry export (`CLAUDE_CODE_ENABLE_TELEMETRY`) reports tokens per API request too, but a plugin cannot turn it on, and PostHog takes its logs only into the Logs product, apart from events. The session summary needs no setup and lands next to Skeleton's events.

Nothing else leaves the machine: no prompts, args, paths, repository names or replies. The distinct id is the shared `~/.config/ai-tooling/install-id` when a tool created it after an opt-in, and otherwise a fresh id per event. The project key in `scripts/lib/skill-usage/posthog.mjs` can only write. Each send has a 1.5-second limit and fails silently. Turn it off with `DO_NOT_TRACK=1` or `TOOLBOX_TELEMETRY=0`; `TOOLBOX_POSTHOG_HOST` points it elsewhere. The local `events.jsonl` is written either way.

## Where the data lives

Everything is written to `~/.toolbox/skill-analytics/`, or to `TOOLBOX_ANALYTICS_DIR` if you set it. It holds private prompts from every project, so it never goes in this repository.

| Path                       | Contents                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `episodes/*.json`          | One skill call: trigger, prompt, args, reasoning, actions, reply, next prompt, free signals. A call inside a subagent also has `subagent` (agent id and type) |
| `events.jsonl`             | The live event log from the hooks above                                                                                                                       |
| `sessions.jsonl`           | One summary per finished session (tokens, Skeleton exposure), from the `session --hook` command                                                               |
| `candidates/*.json`        | A turn with no toolbox skill that matched a skill's fingerprint                                                                                               |
| `bodies/<sha>.md`          | The exact skill text each episode loaded                                                                                                                      |
| `judgments.jsonl`          | Episode verdicts, cached by episode id and rubric version                                                                                                     |
| `misses.jsonl`             | Missed-trigger verdicts                                                                                                                                       |
| `judge-errors.jsonl`       | Judge replies that could not be read. These cases are retried next run                                                                                        |
| `report.md`, `report.json` | The latest report                                                                                                                                             |

Bench, judge and harness sessions are skipped by where they started (see `isBenchPath` in `scripts/lib/skill-usage/claude-transcript.mjs`). The event log skips them by working directory.

Subagent transcripts (`<project>/<session>/subagents/agent-<id>.jsonl`) are archived like sessions. Their prompt is the parent agent's brief, so their episodes count as "briefed by another agent". They add no missed-trigger candidates: the fingerprints were written for requests from a person. The `--hook` archive of one session also archives that session's subagents.

## What is measured

An episode runs from a skill call to the user's next real prompt. Task notifications, tool results and interrupts stay inside it.

| Question           | Free signals (every episode)                                                                        | Judge (sample)                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| How was it called? | Typed `/skill`, chosen by the agent, nested in another skill, briefed by another agent              |                                                                                  |
| Why?               | The prompt, the skill args, the agent's reasoning before the call                                   | Intent in a few words                                                            |
| Right skill?       | Another toolbox skill started in the same episode; the next prompt names a different skill          | Routing fit and a better skill                                                   |
| What happened?     | Tool calls, errors, permission denials, subagents, tokens, duration, interrupts                     | Whether the agent followed the skill text                                        |
| Did it work?       | Next prompt is a correction, a repeat, an acceptance or a new topic; commits, PRs, last test result | Outcome, a 1–5 score, failure mode, evidence quotes, the skill sentence involved |
| Which version?     | Hash of the loaded skill text, matched to a git commit of `<slug>/SKILL.md`                         |                                                                                  |

### Missed triggers

A missed trigger leaves no record, so the tool finds candidates first. Each turn with no toolbox skill call is tested against cheap fingerprints in `scripts/lib/skill-usage/fingerprints.mjs`. For example, `taste` matches three or more edits to UI files, or a landing-page request. The judge then decides, from the skill's description and its "Not …" limits, whether the request called for the skill. The report estimates recall as calls ÷ (calls + estimated misses), and quotes the description phrase each miss should have matched. Since routing depends only on the description, that phrase is the first place to look.

Each candidate also records `unlisted`: the candidate skills that were missing from the skill list Claude Code showed the model in that session (its `skill_listing` attachment). A miss on an unlisted skill is an install or listing problem, not a description problem, and the report counts these apart as "Not listed". The value is null for transcripts without a listing.

Two free signals need no judge. A user typing `/skill` right after the agent worked without it is the clearest miss. The report also names the non-toolbox skills that ran in candidate tasks. Only some compete: a design plugin such as `taste-skill:*` does, a browser helper does not.

## Limits

- **Transcript format.** It is internal to Claude Code and changes between versions. Unknown records are counted, not fatal, and each episode stores the Claude Code version.
- **Heuristics.** The next-prompt classifier is keyword-based. Read the judged columns before trusting a rate.
- **Small counts.** Rates under five cases show as counts only.
