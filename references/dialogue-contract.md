# Dialogue contract

<!-- doc-meta: owner=eng -->

**Portable stub (incomplete):** Toolbox ships only this baseline. **Product checks (JTBD / trust / cross-surface) are not defined here.**

Consumer projects remap the full dialogue contract through their `AGENTS.md` / project docs (`dialogue-contract.md` or equivalent) or a consumer-local skill.

## What this file is for

- Canonical ambient SSOT for skills. Opened via GitHub raw URLs from installed skill bodies.
- Prevents agents from treating a thinned matrix as complete consumer product gates.

## Portable baseline (incomplete)

Invariants shared by dialogue modes (such as grill). Full Product checks and consumer handoffs live in the consumer SSOT.

1. **Repo-first** — Prefer search/read over asking the user for repo-answerable facts.
2. **One branch at a time** — Settle a choice that could change the design before the ones that depend on it; small unrelated questions may share a message.
3. **Anti-premature closure** — Do not ship exit artifacts until that mode’s exit tests are met.
4. **Concise turns** — Short mirrors and questions. Sessions can run many turns.

**If you only have this stub:** prefer consumer dialogue-contract context when it arrived as the skill loaded or the project's `AGENTS.md` points to it. Apply that before Product checks or consumer product ambient gates.

## Related

- Mode protocols live in each skill’s `SKILL.md`.
