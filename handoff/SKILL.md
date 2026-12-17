---
name: handoff
description: Use when handing work to another agent - subagent prompt, thread brief, fresh chat, half-done work. Writes goal, pointers, skill to load.
---

# Handoff

<!-- source-of-truth: any agent-to-agent transfer — briefs, subagent prompts, continuation packs; **what to rip out**, not full orchestration. -->
<!-- doc-meta: owner=eng -->

**Orchestrator** — every agent-to-agent (A2A) transfer. Shared vocabulary → [process-skill-composition.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/v2/process-skill-composition.md).

References: [pack.md](references/pack.md) · [output.md](references/output.md) · [handoff-subagent-dispatch.md](references/handoff-subagent-dispatch.md)

When you calibrate claims, read [research-basis.md](references/research-basis.md).

## When this applies

Any time another agent will do work you describe. The receiver knows only what you send.

| Kind             | Examples                                                                                                    | Channel                                                            |
| ---------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Brief**        | Subagent or Task prompt, new project thread, a message asking a peer session or another agent to take a job | `channel:brief` — sent through that tool                           |
| **Continuation** | Half-done work moves to a fresh chat, a new session, or another client                                      | `channel:prompt` (user asks) or `channel:artifact` (model-invoked) |

New work and half-done work use the same rules. Same-session continuation with no transfer is out of scope.

## Non-negotiables

1. **Name the skill** — when the receiver's job matches a skill it has, the brief tells it to load that skill first, by name. Receivers follow the brief over their own skill list. A brief that names the skill gets it used; a generic "use your skills" line does not. Pick from the receiver's skill list or the toolbox routing index (for example `tdd` for new behaviour, `evidence-based-debugging` for a bug, `probe` for a why-question, `workflow` for several jobs). Write the name as the receiver's list shows it (`toolbox:tdd` under the plugin). Omit the line when no skill fits; do not guess.
2. **Pointers not bodies** — paths, URLs, SHAs. Never paste plans, PRDs, or diffs into a handoff.
3. **Honest state** — done vs in-progress vs broken. When you claim progress, cite commits or tests.
4. **Redact** secrets, tokens, and PII before write or paste.
5. **The user's words** — when the job came from a person, quote or attach their message rather than retelling it, so the receiver sees the real ask.
6. **Channel prompt** — user `/handoff` → **no disk** (`_agent/handoffs/` forbidden).
7. **Channel artifact** — model-invoked → subagent write mandatory. Coordinator-primary write is a **violation**.

## Workflow

1. **Pick the kind and channel** — brief or continuation, then the closest rows in [pack.md](references/pack.md). These values control production only; keep them out of the receiving text.
2. **Pick the skill** — match the receiver's job (not your own) to one skill. Several separate jobs → one brief per job, or `workflow`.
3. **Gather** — minimal claims from the thread: goal, the user's words, decisions, state, pointers, limits, how to report back. Omit empty categories.
4. **Deliver** per [output.md](references/output.md):
   - `channel:brief` → task brief as the tool's prompt or message
   - `channel:prompt` → fenced continuation prompt in clear English
   - `channel:artifact` → [handoff-subagent-dispatch.md](references/handoff-subagent-dispatch.md) → paste stub only

For a target client (Codex, Cursor, Claude Code, ChatGPT, Copilot, custom), use the interface matrix in [pack.md](references/pack.md). When an interface exposes no artifact API, fall back to `channel:prompt`. Do not claim a client API you have not seen in context.

If the next session needs only review state, use `Pack: fix-loop` instead of `Pack: full`.

## Consumer bindings

Project-specific context can arrive when the skill loads.
