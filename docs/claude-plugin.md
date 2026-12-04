# Claude Code plugin and marketplace

<!-- source-of-truth: how toolbox ships as a Claude Code plugin, where it works, and how to move to it from hand-added hooks. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=.claude-plugin/plugin.json,.claude-plugin/marketplace.json,hooks/hooks.json -->

This repository is a Claude Code plugin and the `csark0812` plugin marketplace. The marketplace lists two plugins:

| Plugin     | Source                                 | What it installs                                                                                                       |
| ---------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `toolbox`  | This repository                        | All 26 flat skills as `toolbox:<skill>`, and the [skill-usage](skill-usage.md) hooks with the `claude_session` summary |
| `personal` | `csark0812/personal-toolbox` (private) | The `voice` and `refine` skills. Needs GitHub access to that repository on the machine                                 |

```bash
claude plugin marketplace add csark0812/toolbox
claude plugin install toolbox@csark0812
claude plugin install personal@csark0812   # optional, private
```

The `toolbox` entry has no `version`, so each install follows the commits on `main`. Turn on auto-update for the marketplace under **Marketplaces** in `/plugin`, or run `claude plugin marketplace update csark0812`. The public repository needs no credentials. For `personal`, run `gh auth login` and then `gh auth setup-git`, so the clone can use a stored credential without a prompt. On a machine with no GitHub SSH key, also set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1`.

## Where it works

| Agent                                                       | Skills                                                                                                                                                                                             | Hooks and telemetry                                                                                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Claude Code: terminal, IDE extensions, desktop app Code tab | Yes                                                                                                                                                                                                | Yes. Hooks need `node` 22 or later on `PATH`                                                                                  |
| Codex                                                       | Not from this plugin. Codex reads `.claude-plugin/marketplace.json` as a legacy catalog, but it finds plugin skills only under `skills/`, and toolbox keeps them at the root. Use `npx skills add` | No. Codex runs plugin hooks only after review, and its hook input is not the Claude Code payload that `skill-usage.mjs` reads |
| Cursor                                                      | Use `npx skills add` (see the README). Cursor plugins use `.cursor-plugin/` manifests                                                                                                              | No. Cursor hook events (`preToolUse`, `sessionEnd`) have other names and payloads                                             |
| claude.ai chat and Cowork                                   | Upload skills there separately                                                                                                                                                                     | No. The hooks read local Claude Code transcripts                                                                              |

Keep `npx skills add` for Cursor and Codex. For Claude Code, use the plugin instead of the `~/.claude/skills/` copy, or every skill is listed twice.

## On a work computer

Personal plugins install on a managed machine unless the organization's managed settings stop them. Run `/status` and look for `Enterprise managed settings` in `Setting sources`. If it is there, these keys decide the result:

| Managed key                                       | Effect on this marketplace                                                                          |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `strictKnownMarketplaces` (`allowedMarketplaces`) | An allowlist without `csark0812/toolbox` refuses the marketplace: `is blocked by enterprise policy` |
| `blockedMarketplaces`                             | A matching entry refuses it                                                                         |
| `allowManagedHooksOnly`                           | Skills load, but the plugin's hooks do not run, so no analytics are recorded                        |
| `strictPluginOnlyCustomization`                   | Does not stop a marketplace plugin. It stops user-level skills and hooks                            |
| `enabledPlugins` set to `false`                   | Blocks the plugin at every scope                                                                    |

Two more checks are not technical. The `personal` plugin needs your own GitHub credential on that machine. The hooks send skill names and session token counts to the personal "AI Tooling" PostHog project, with no prompts, code, paths or repository names. Check your employer's policy first. To keep the skills and send nothing, set `TOOLBOX_TELEMETRY=0` in that machine's `~/.claude/settings.json` `env` block. The local `~/.toolbox/skill-analytics/` files are still written.

## Moving from hand-added hooks

Hand-added hooks in `~/.claude/settings.json` call `node <clone>/scripts/skill-usage.mjs`. The plugin registers the same hooks. Both are safe to keep for a while: a clone hook does nothing while `enabledPlugins` turns on `toolbox@<marketplace>`, so no event is counted twice.

1. Install the plugin: `claude plugin marketplace add csark0812/toolbox`, then `claude plugin install toolbox@csark0812`.
2. Start a session, call one toolbox skill, and end the session. Check `~/.toolbox/skill-analytics/events.jsonl` for one `skill-start` line per call, and `sessions.jsonl` for one line.
3. Remove the six toolbox hooks from `~/.claude/settings.json`: the `Skill` entries under `PreToolUse`, `PostToolUse` and `PostToolUseFailure`, and the `skill-usage.mjs` entries under `UserPromptExpansion`, `SubagentStart` and `SessionEnd`. Keep every other hook.
4. Remove the skill copies that `npx skills add -g` put in `~/.claude/skills/` for Claude Code, so each skill is listed once. Keep the Cursor and Codex copies.

## Token data

The `claude_session` event (see [skill-usage.md](skill-usage.md#session-summaries)) sums tokens per session and records Skeleton exposure. Skeleton's `skeleton_command` events carry the same `session_hash`, because both hash the Claude Code session id. That join compares sessions with and without Skeleton, so no Skeleton plugin is needed for it.

Claude Code's own OpenTelemetry export reports tokens and cost per API request (`claude_code.api_request`). It is an optional extra, not a replacement. A plugin cannot turn it on: set `CLAUDE_CODE_ENABLE_TELEMETRY=1` and the `OTEL_*` variables in the `env` block of `~/.claude/settings.json`. PostHog accepts OTLP logs at `https://us.i.posthog.com/i/v1/logs` with the project token, into its Logs product, apart from events. It does not take OTLP metrics.
