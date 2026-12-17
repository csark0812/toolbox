# Handoff pack & channel

<!-- doc-meta: owner=eng -->

How to **choose what to include** and **how to deliver** it. Compact procedure → [output.md](output.md). Member write rules → [handoff-subagent-dispatch.md](handoff-subagent-dispatch.md).

**Channel** = delivery to the receiving agent. **Pack** = how much context to include. **Goal** = what the receiver must do. **Skill** = what the receiver loads first.

Shared composition rules → [process-skill-composition.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/v2/process-skill-composition.md).

The menus below are **starting points**, not limits. Pick the closest row. Omit empty sections.

Channel and pack values are producer controls. Do not add them to the receiving prompt or handoff artifact.

## Channel (delivery)

| Channel      | When                                                         | Output                                                            |
| ------------ | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| **brief**    | You start another agent on a job: subagent, new thread, peer | Task brief passed as that tool's prompt or message — **no disk**  |
| **prompt**   | User `/handoff` or explicit hand-off ask                     | Fenced paste block only — **no disk**                             |
| **artifact** | Model-invoked (context pressure)                             | Subagent writes `<workspace>/_agent/handoffs/` + short paste stub |

Same-root rule: `@_agent/handoffs/...` resolves against the **next chat's workspace**. Write under that root, not the unrelated current root.

## Pack (how much to rip in)

| Pack         | When                                         | Include                                                              |
| ------------ | -------------------------------------------- | -------------------------------------------------------------------- |
| **pointers** | Next session only needs goal + where to look | Goal, Start with, files and links — skip narrative                   |
| **fix-loop** | Review/fix loop continuation only            | Goal, open themes/hotspots, pointers to PR/commits — skip full recap |
| **slice**    | One bounded area                             | Goal, current state, and files or links for that slice               |
| **full**     | Default long session                         | Current state, files and links, and other non-empty sections         |

**Token rule:** pointers not bodies — plans, PRDs, diffs, review synthesis stay at paths/URLs. Redact secrets before write or paste (`[REDACTED]`).

## Skill (receiver's first load)

Match the receiver's job to one skill it has, and name it in the brief. Use the receiver's skill list, or the toolbox routing index when the receiver has toolbox:

| Receiver's job                                         | Skill                      |
| ------------------------------------------------------ | -------------------------- |
| Bug, error, failing test, wrong output to fix          | `evidence-based-debugging` |
| Is a claim right, or why does something happen; no fix | `probe`                    |
| Add or change behaviour with rules                     | `tdd`                      |
| Rename, move, migrate with output unchanged            | `refactor-companion`       |
| Two or more separate jobs, or resuming work            | `workflow`                 |
| Review a branch, PR or diff                            | `code-review`              |
| Get an open PR green                                   | `babysit-pr`               |
| Shape a fuzzy idea before building                     | `grill`                    |

The full list is in [hooks/skill-routing.md](https://raw.githubusercontent.com/csark0812/toolbox/main/hooks/skill-routing.md). Name the skill for the receiver's job, which can differ from yours: a coordinator triaging a bug report sends `evidence-based-debugging`, not `handoff`. Omit the line when nothing fits.

## Goal (next-session lens)

Write `Goal:` as one line in the delivered output. Examples include `implement`, `review`, `probe`, `plan-revise`, and `harden-auth`.

Infer the goal from the session state. If the goal is unclear, ask once.

## Gather (coordinator → member or inline prompt)

From thread, take **claims only** — do not invent progress:

1. Original ask (one line). Fold it into current state for `Pack: pointers`. If `Pack: full` needs more context, expand it.
2. Decisions. If a decision exists, add one bullet.
3. Work done / current state (honest)
4. Pointers (paths, PR, issue, branch, SHAs)
5. Blockers, failed attempts, and next actions. **If a category is empty, omit it.**

For **prompt** channel: compact into fenced block per [output.md](output.md). For **artifact** channel: pass bullets to subagent per [handoff-subagent-dispatch.md](handoff-subagent-dispatch.md).

## Interface matrix

Use this map when the ask names a target client or API.

| Interface                                | Channel preference                                      | Required action                                                                           | Notes                                                                      |
| ---------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Codex API / UI                           | `prompt` for user handoff; `artifact` for model-invoked | `prompt`: emit fenced block; `artifact`: write handoff file under `_agent/handoffs`       | Keep path output in the next workspace root                                |
| Cursor                                   | `prompt`                                                | Emit prompt block and include target workspace absolute path                              | Use artifact only if the caller explicitly supports subagent handoff write |
| Claude Code                              | `prompt`                                                | Emit prompt block; if an API exists, post block as first user message in new conversation | Do not claim a specific client method unless verified in context           |
| Claude API / GPT-style interface         | `prompt`                                                | Convert canonical payload into a seed user message                                        | Keep one-line blocks and short instructions                                |
| ChatGPT UI / Assistant                   | `prompt`                                                | Create a fresh conversation with the prompt payload                                       | Include exact `Open workspace` target for handoff context                  |
| GitHub Copilot Chat                      | `prompt`                                                | Provide prompt payload to the new IDE chat thread                                         | Avoid claiming workspace automation unless plugin confirms it              |
| Model-invoked automation / subagent host | `artifact` when supported                               | Write handoff file in `_agent/handoffs`; return stub                                      | Same-root resolution uses target workspace                                 |
| Unknown or unsupported interface         | `prompt`                                                | Emit strict prompt block only                                                             | Add note in `Current state` when degrading to prompt                       |

### Codex API branch

Use this when the ask explicitly targets Codex API execution. For `channel:prompt`, start a fresh chat with the prompt block, or use `create_thread` for a new Codex task and then `send_message_to_thread` with the block. For `channel:artifact`, spawn the subagent writer path and emit only the stub. If a required API is unavailable, fall back to `channel:prompt`; never fabricate tool calls.

### Client execution checklist

1. Confirm channel and target interface.
2. Build the same payload from minimal sections.
3. Choose the interface branch from the matrix.
4. Emit only what that branch permits (prompt block or artifact path stub).
5. Validate redaction, workspace correctness, and forbidden fields (`channel`, `pack`) are absent.
