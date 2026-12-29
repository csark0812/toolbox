# Claude Code plugin and marketplace

<!-- source-of-truth: how toolbox ships as a Claude Code plugin, where it works, and how to move to it from hand-added hooks. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=.claude-plugin/plugin.json,.claude-plugin/marketplace.json,.cursor-plugin/plugin.json,.cursor-plugin/marketplace.json,hooks/hooks.json,plugins/skeleton/.cursor-plugin/plugin.json,plugins/skeleton/hooks/hooks.json,plugins/skeleton/scripts/session.mjs,scripts/skill-routing.mjs,hooks/skill-routing.md,scripts/bash-output-cap.mjs -->

This repository is a Claude Code plugin and the `csark0812` plugin marketplace. It is also a Cursor plugin (`.cursor-plugin/`), with skills only; see [Cursor](#cursor). Its Cursor marketplace also lists a Cursor `skeleton` plugin; see [Skeleton in Cursor](#skeleton-in-cursor). The Claude Code marketplace lists three plugins:

| Plugin     | Source                                 | What it installs                                                                                                                                                                                                                                                                    |
| ---------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toolbox`  | This repository                        | All flat skills as `toolbox:<skill>`, the [skill-usage](skill-usage.md), [task outcome](task-outcomes.md), [feedback](feedback.md) and [design outcome](design-outcomes.md) hooks, a [skill-routing](#skill-routing) `SessionStart` hook, and a [Bash output cap](#bash-output-cap) |
| `personal` | `csark0812/personal-toolbox` (private) | The `voice` and `refine` skills. Needs GitHub access to that repository on the machine                                                                                                                                                                                              |
| `skeleton` | `plugin/` in `csark0812/skeleton`      | A `SessionEnd` hook that sends Skeleton's `skeleton_session` event: session tokens and Skeleton use. See Skeleton's `docs/telemetry.md`                                                                                                                                             |

```bash
claude plugin marketplace add csark0812/toolbox
claude plugin install toolbox@csark0812
claude plugin install personal@csark0812   # optional, private
claude plugin install skeleton@csark0812   # optional, Skeleton session telemetry
```

The `toolbox` entry has no `version`, so each install follows the commits on `main`. Turn on auto-update for the marketplace under **Marketplaces** in `/plugin`, or run `claude plugin marketplace update csark0812`. The public repository needs no credentials. For `personal`, run `gh auth login` and then `gh auth setup-git`, so the clone can use a stored credential without a prompt. On a machine with no GitHub SSH key, also set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1`.

The `skeleton` entry pins a commit (`sha`). The claude.ai account's copies, which Claude Desktop and cloud sessions run, refresh when this repository changes and not when `csark0812/skeleton` does, so without a pin a Skeleton release could wait there unseen. The daily `pin-skeleton-plugin` workflow moves the pin to the latest commit that changed Skeleton's `plugin/` folder. It runs the `test` workflow on its commit and, only when that passes, records the pass as a `test` commit status and pushes to `main`. `main` requires that check, and GitHub does not count the checks of a workflow started by hand or by another workflow. Run it by hand from the Actions tab to ship one sooner.

## Skill routing

Claude Code's skill list has a fixed size and cuts plugin skills' descriptions first when it is full. A `SessionStart` hook (`scripts/skill-routing.mjs`) adds [hooks/skill-routing.md](../hooks/skill-routing.md), a one-line-per-skill index of when each automatic toolbox skill applies, so routing does not depend on the list's room. It runs on startup, resume, `/clear` and after compaction, and adds under 3,250 characters. It also tells a session that briefs another agent or thread, such as a project coordinator, to open the brief with `Load toolbox:<skill> first`: receivers follow their brief over their own skill list. Set `TOOLBOX_SKILL_ROUTING=0` to turn it off. When you add or rename an automatic skill, add its line; `tests/skill-routing.test.js` fails until you do.

## Bash output cap

Every tool result stays in context and is re-read on each later model call until the conversation compacts. A `PostToolUse` hook on `Bash` (`scripts/bash-output-cap.mjs`) cuts long output before Claude sees it. Searches and diffs (`rg`, `grep`, `find`, `ls`, `git diff`/`log`/`show`/`grep`/`blame`) keep their first 4,000 characters. Other commands keep 8,000: the head and the tail, so a test summary at the end survives. Stderr keeps 2,000. The full output is saved under the system temp folder (`toolbox-output/<tool-use-id>.txt`), and the cut result says where, so Claude can read a range of it or narrow the command. Set `TOOLBOX_OUTPUT_CAP=0` to turn it off, or change the limits with `TOOLBOX_OUTPUT_CAP_SEARCH` and `TOOLBOX_OUTPUT_CAP_OTHER` (characters). On a week of Mac transcripts (Dec 2026), these limits would have removed about 2.6% of all context tokens.

## Where it works

| Agent                                                            | Skills                                                                                                                                                                                             | Hooks and telemetry                                                                                                                                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code: terminal, IDE extensions, desktop app Code tab      | Yes                                                                                                                                                                                                | Yes. Hooks need `node` 22 or later on `PATH`                                                                                                                                                  |
| Codex                                                            | Not from this plugin. Codex reads `.claude-plugin/marketplace.json` as a legacy catalog, but it finds plugin skills only under `skills/`, and toolbox keeps them at the root. Use `npx skills add` | No. Codex runs plugin hooks only after review, and its hook input is not the Claude Code payload that `skill-usage.mjs` reads                                                                 |
| Cursor                                                           | Yes, through the Cursor plugin (`.cursor-plugin/plugin.json`). See [Cursor](#cursor)                                                                                                               | Not the skill-usage hooks: Cursor hook events (`preToolUse`, `sessionEnd`) have other names and payloads. The separate Cursor `skeleton` plugin sends `skeleton_session` without token totals |
| Claude Code cloud sessions (claude.ai/code, Claude app projects) | Yes, once the marketplace is added to your claude.ai account. See [Cloud sessions](#cloud-sessions)                                                                                                | The hooks run, but each cloud container is discarded, and PostHog is reached only if the environment's network access allows `us.i.posthog.com`                                               |
| claude.ai chat and Cowork                                        | Synced plugins can load there, but these skills are written for coding sessions                                                                                                                    | No. The hooks read local Claude Code transcripts                                                                                                                                              |

Keep `npx skills add` for Codex. For Claude Code and Cursor, use the plugin instead of the `npx skills add` copy, or every skill is listed twice.

## Cursor

Cursor loads a personal plugin from a folder under `~/.cursor/plugins/local/`. Clone this repository there; Cursor does not follow a symlink that points outside that folder:

```bash
git clone https://github.com/csark0812/toolbox ~/.cursor/plugins/local/toolbox
```

Then run **Developer: Reload Window** and check **Customize** for the toolbox skills. Update with `git -C ~/.cursor/plugins/local/toolbox pull`. Remove the `~/.cursor/skills/` copies that `npx skills add` made. On a Cursor Enterprise plan, an admin must turn on **Allow local plugin imports**. On a Teams or Enterprise plan, an admin can instead import this repository as a team marketplace (`.cursor-plugin/marketplace.json`).

The Cursor manifest lists every skill folder by path, because a `skills` value replaces Cursor's default `skills/` scan. `tests/plugin-manifests.test.js` fails when a skill folder is missing from that list.

## Skeleton in Cursor

`plugins/skeleton/` is a Cursor plugin with the same name as the Claude Code `skeleton` plugin, and `.cursor-plugin/marketplace.json` lists it next to `toolbox`. It has no skills and no rules. The Skeleton skill stays a per-repository copy that `skeleton init --skills` pins to the installed CLI version, so a plugin copy would list it twice in those repositories and could disagree with the CLI.

Its hooks send the same `skeleton_session` event as the Claude Code plugin, with `client: "cursor"` and `$lib: "skeleton-cursor-plugin"`:

| Hook                  | What it records                                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `afterShellExecution` | Shell calls, Skeleton CLI calls, and `skeleton context` calls                                              |
| `preCompact`          | Context compactions and the largest `context_tokens` before one                                            |
| `sessionEnd`          | Sends the event with duration, end reason, model, and whether a workspace root is in a Skeleton repository |

Cursor hook input has no token totals, so the Cursor event has no `input_tokens`, `output_tokens`, or `total_tokens`. Compare token spend in Claude Code sessions only. `session_hash` is a hash of Cursor's `conversation_id`, so it does not join `skeleton_command` events. The hooks keep a small count file per conversation in the temp folder and delete it at `sessionEnd`. They send no prompt, reply, command, path, or name, and they use the Skeleton CLI's off switches (`DO_NOT_TRACK`, `SKELETON_TELEMETRY=0`, `skeleton telemetry off`).

To install it alone, without the toolbox skills, clone only that folder and link it from inside `~/.cursor/plugins/local/`. The link points inside the folder, so Cursor follows it:

```bash
git clone --filter=blob:none --sparse https://github.com/csark0812/toolbox ~/.cursor/plugins/local/.csark0812
git -C ~/.cursor/plugins/local/.csark0812 sparse-checkout set plugins/skeleton
ln -s .csark0812/plugins/skeleton ~/.cursor/plugins/local/skeleton
```

The sparse clone has no `.cursor-plugin/` folder at its root, so Cursor does not load toolbox from it. Update with `git -C ~/.cursor/plugins/local/.csark0812 pull`, then run **Developer: Reload Window**. On a Teams or Enterprise plan, importing this repository as a team marketplace offers `skeleton` next to `toolbox`. Hooks need `node` 22 or later on `PATH`.

## Cloud sessions

Plugins installed on a computer do not reach cloud sessions. A cloud session loads the plugins on your claude.ai account instead:

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins) and add the marketplace `csark0812/toolbox` from GitHub.
2. Turn on `toolbox` (and `personal`, if claude.ai can read the private repository).
3. Start a new session. A session that is already running does not pick it up.

The same account plugins also sync to terminal sessions as `toolbox@synced`. Do not also install `toolbox@csark0812` on that computer, or every skill is listed twice. Turn one of the two off in `/plugin`.

## On a work computer

Personal plugins install on a managed machine unless the organization's managed settings stop them. Run `/status` and look for `Enterprise managed settings` in `Setting sources`. If it is there, these keys decide the result:

| Managed key                                       | Effect on this marketplace                                                                          |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `strictKnownMarketplaces` (`allowedMarketplaces`) | An allowlist without `csark0812/toolbox` refuses the marketplace: `is blocked by enterprise policy` |
| `blockedMarketplaces`                             | A matching entry refuses it                                                                         |
| `allowManagedHooksOnly`                           | Skills load, but the plugin's hooks do not run, so no analytics are recorded                        |
| `strictPluginOnlyCustomization`                   | Does not stop a marketplace plugin. It stops user-level skills and hooks                            |
| `enabledPlugins` set to `false`                   | Blocks the plugin at every scope                                                                    |

Two more checks are not technical. The `personal` plugin needs your own GitHub credential on that machine. The toolbox hooks send toolbox skill names, and the `skeleton` plugin sends session token counts, to the personal "AI Tooling" PostHog project, with no prompts, code, paths or repository names. Check your employer's policy first. To keep the skills and send nothing, set `DO_NOT_TRACK=1` in that machine's `~/.claude/settings.json` `env` block, or skip the `skeleton` plugin and set `TOOLBOX_TELEMETRY=0`. The local `~/.toolbox/skill-analytics/` files are still written.

## Moving from hand-added hooks

Hand-added hooks in `~/.claude/settings.json` call `node <clone>/scripts/skill-usage.mjs`. The plugin registers the same hooks. Both are safe to keep for a while: once the clone is on a commit with the plugin, a clone hook does nothing while `enabledPlugins` turns on `toolbox@<marketplace>`, so no event is counted twice. A plugin synced from claude.ai (`toolbox@synced`) is not in `enabledPlugins`, so with that route remove the hand-added hooks right away.

1. Pull the toolbox clone, then install the plugin: `claude plugin marketplace add csark0812/toolbox`, then `claude plugin install toolbox@csark0812`.
2. Start a session, call one toolbox skill, and end the session. Check `~/.toolbox/skill-analytics/events.jsonl` for one `skill-start` line per call.
3. Remove the six toolbox hooks from `~/.claude/settings.json`: the `Skill` entries under `PreToolUse`, `PostToolUse` and `PostToolUseFailure`, and the `skill-usage.mjs` entries under `UserPromptExpansion`, `SubagentStart` and `SessionEnd`. Keep every other hook.
4. Remove the skill copies that `npx skills add -g` put in `~/.claude/skills/` for Claude Code, so each skill is listed once. When `~/.claude/skills` is a symlink to `~/.agents/skills`, those copies also serve other agents that read `~/.agents/skills`; copy the toolbox skills to `~/.codex/skills/` first if Codex still needs them.

## Token data

Toolbox telemetry covers toolbox skills only. Per-session token totals and Skeleton use belong to Skeleton's study, so the `skeleton` plugin sends them as `skeleton_session`. Both tools hash the Claude Code session id the same way, so `toolbox_skill_call`, `skeleton_command` and `skeleton_session` join on `session_hash` in the shared PostHog project.

Claude Code's own OpenTelemetry export reports tokens and cost per API request (`claude_code.api_request`). It is an optional extra. A plugin cannot turn it on: set `CLAUDE_CODE_ENABLE_TELEMETRY=1` and the `OTEL_*` variables in the `env` block of `~/.claude/settings.json`. PostHog accepts OTLP logs at `https://us.i.posthog.com/i/v1/logs` with the project token, into its Logs product, apart from events. It does not take OTLP metrics.
