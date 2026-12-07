# toolbox

<!-- source-of-truth: user-level process and orchestrator Cursor/Claude agent skills. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/check-rendered-interface.mjs -->

Public process SSOT. Engineers install skills globally (`-g`). Product repos keep product workflows and shared standards — they should not vendor these process skill folders.

New skill packages can start from the public [skeleton](https://github.com/csark0812/skeleton) template. Private preference skills live in a separate global install outside this repo.

See [Christopher's profile](https://github.com/csark0812) for the mobile infrastructure, state tooling, and agent-workflow projects around this repository.

Requires **Node ≥ 22**. Contributor cold-start: [AGENTS.md](AGENTS.md). No runtime environment variables are required (see `.env.example`).

## Install

Install destinations (where agents look):

| Agent       | Project-scoped    | Global              |
| ----------- | ----------------- | ------------------- |
| Cursor      | `.agents/skills/` | `~/.cursor/skills/` |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex       | `.agents/skills/` | `~/.codex/skills/`  |

Toolbox **process** skills install to **Global** only. Project skill dirs are for consumer product/standards skills (and planning overlays), not vendored toolbox process copies.

```bash
# Process / orchestrators — user-level (`*` = registered skill slugs only; not soft-default templates)
npx skills add csark0812/toolbox --skill '*' -g --agent cursor claude-code codex -y
npx skills update -g
```

**Claude Code plugin:** the same skills, plus the [skill-usage](docs/skill-usage.md#claude-code-plugin) hooks, install as one plugin. Use it instead of the `npx skills add` copy for Claude Code, not beside it, or each skill is listed twice:

```bash
claude plugin marketplace add csark0812/toolbox
claude plugin install toolbox@csark0812
```

For Cursor and cloud sessions, see [claude-plugin.md](docs/claude-plugin.md).

Shorthand for `https://github.com/csark0812/toolbox`. The `@` prefix (npm-style scopes) is not supported by the skills CLI — use `csark0812/toolbox`.

**Clone dogfood:** project sync of toolbox process skills is allowed **only inside this toolbox clone** while authoring (e.g. local suite work). Do not commit toolbox process skills into other repos.

## In a consumer repo

Skeleton can audit the repo’s docs/skills perimeter. Toolbox process skills still install **globally** on each engineer’s machine — not into the consumer skill tree.

```bash
# Optional: audit scaffolding only (does not install toolbox process skills)
npm install -D @csark0812/skeleton
npx skeleton init --skills

# Process skills — user-level
npx skills add csark0812/toolbox --skill '*' -g --agent cursor claude-code codex -y
npx skills update -g
```

After init, edit `skeleton.toml` for your layout and run `npx skeleton audit self` to verify.

### Roles

| Piece                            | Role                                                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| **toolbox** (this repo)          | Process skill SSOT — installed user-level (`-g`), not vendored into consumer repos              |
| **skeleton**                     | Docs/skill registry linter — validates links, banners, and scan perimeter                       |
| **Consumer-local skills / docs** | Product docs and soft-default planning recipes after opt-in — **consumer repos only**           |
| **`references/`**                | Canonical ambient reference docs — skills link via GitHub raw URLs (not copied into each skill) |

Do not edit installed `SKILL.md` copies in place. Process SSOT updates via global install / this repo. Consumer-local skills and project docs (`AGENTS.md`) carry product-local context.

Ambient shared refs live once under [`references/`](references/). Skill bodies open them via `raw.githubusercontent.com/csark0812/toolbox/main/...` (network required). Validation: [docs/github-ambient-refs-validation.md](docs/github-ambient-refs-validation.md). Skill-local refs (unique to one skill) stay under `{slug}/references/`.

Process skills are independently complete. Their descriptions route by user intent; declared orchestrators invoke discovered companions. Shared vocabulary and seam contracts live in [process-skill-composition.md](references/v2/process-skill-composition.md).

### Planning references (fail-loud vs soft-default)

Fail-loud planning stubs live under `references/planning/*.md` and are linked from skills via GitHub raw URLs — do not execute Linear / `docs/prds/` recipes from them. Soft-default recipe trees are **not** shipped inside portable skill trees and are **not** installed by `--skill '*'`.

Canonical recipes live under `references/planning/soft-default/` and are packaged as [`templates/planning-soft-default/`](templates/planning-soft-default/) plus the binder [`templates/soft-default-planning.md`](templates/soft-default-planning.md). Opt in by re-homing the pack and binder in a consumer-local skill, or in project docs that `AGENTS.md` points to. Remapping consumers must omit that binder and map planning paths to project docs instead.

### Migration (from project `--copy`)

Existing committed toolbox process skill dirs keep loading until removed. Delete only vendored copies of registered toolbox skill slugs under project skill dirs; keep product/standards skills; reinstall process skills with `-g`. A consumer-local soft-default planning skill is consumer-owned, not a toolbox process skill. See [docs/tiers.md](docs/tiers.md).

See the [design and CSS source index](references/design-source-index.md) for the source material behind the new design skills. The [replacement matrix](references/design-replacement-matrix.md) maps old capabilities to their new owners. The [rendered browser verifier](scripts/check-rendered-interface.mjs) checks a served page for overflow, page errors, and primary-action visibility, contrast, and keyboard focus.

## Skills

| Group        | Slug                     | Purpose                                                                                         |
| ------------ | ------------------------ | ----------------------------------------------------------------------------------------------- |
| Orchestrator | council                  | Multi-agent depth — create task personas, choose an interaction, run members, synthesize        |
| Orchestrator | handoff                  | A2A cross-session — channel + pack + goal; pointers not bodies                                  |
| Orchestrator | workflow                 | Route engineering work, run step playbooks, and coordinate ownership sessions                   |
| Orchestrator | orchestrate              | Explicit durable multi-unit programs with ownership and recovery                                |
| Process      | code-review              | Choose a task-shaped review mode and file only evidence-backed findings                         |
| Process      | review-walkthrough       | Explain a bounded change through the smallest useful causal story                               |
| Process      | second-opinion           | Adversarial critique of a written artifact — invent lenses; layer council for multi-agent depth |
| Process      | grill                    | Decision-focused dialogue for unclear intent and consequential design choices                   |
| Process      | css-craft                | Focused CSS diagnosis, technique choice, and browser-aware proof                                |
| Process      | taste                    | Build or polish a page or screen so it looks designed for its subject; screenshot and fix       |
| Process      | swatches                 | Choose a look from 2-4 rendered options side by side; records each pick                         |
| Process      | evidence-based-debugging | Reproduce and diagnose failures; demonstrate and verify authorized repairs                      |
| Process      | probe                    | Cited verdict on a specific hunch or claim                                                      |
| Process      | tdd                      | Test-first build at agreed public seams                                                         |
| Process      | prototype                | Throwaway artifact for one design question                                                      |
| Process      | domain-model             | Persist glossary + ADRs when decisions are ready                                                |
| Process      | refactor-companion       | Preserve a target design through evidence-led, proven refactor slices                           |
| Process      | branch-status            | Map unique-ahead branches, stacks, and stale work                                               |
| Process      | i-need-help              | Stop when repeated work makes no progress; ask the current owner for specific help              |
| Process      | create-bounded-commits   | Coordinate ownership, group changes, validate, and create bounded local commits                 |
| Process      | retro                    | Explicit session retrospective with prioritized recommendations for the agent's environment     |
| Process      | babysit-pr               | Drive one open PR to merge-ready: fix CI, resolve conflicts, address threads; never merge       |
| Process      | hillclimb                | Move one measured number to a target through a frozen harness and logged keep-or-revert commits |
| Process      | verification             | Create or maintain an executable repo verification recipe                                       |
| Process      | technical-writing        | Write or revise technical documents around the reader task                                      |
| Process      | strict-english           | Explicit constrained plain-English rewrite                                                      |
| Process      | pq-crypto-audit          | Inventory quantum-vulnerable crypto, rank it, then migrate in small PRs after approval          |

Orchestrators define **agent-to-agent** wiring; process skills describe **what happens**. Layered prompts compose them without peer runtime dependencies. See [docs/tiers.md](docs/tiers.md).

Consumer projects may add product/standards slugs locally. Ambient shared refs are remote (GitHub); skill-local `references/` stay skill-specific. Consumers remap project docs through their `AGENTS.md` or a consumer-local skill. See [docs/tiers.md](docs/tiers.md).

## How toolbox compares with pstack

[pstack](https://github.com/backnotprop/pstack) is the closest comparable skill pack. On every held-out set so far, toolbox beats it overall at lower token cost, but it has not yet met the bar this repo sets for calling it undeniably better. Results come from the [skill bench](docs/skill-bench.md).

**The required bar.** Before toolbox counts as better than pstack at all, a frozen held-out set must give a pooled verdict of **better**, with every skill **better** or **saturated** and a healthy judge. Inconclusive is not enough. Saturated is the one exception: nearly every comparison is a tie because both packs reached the same verified result, and toolbox got there on at least 10% fewer tokens. See [docs/skill-bench.md](docs/skill-bench.md#required-bar-set-after-held-out-v8).

**The strong bar.** On a frozen held-out set, toolbox as installed (no skill named in the prompt) must clear all four conditions against pstack at full strength:

- win at least 90% of decided comparisons pooled across tasks, with the 95% lower bound at least 60%;
- be better on every skill;
- use at least 20% fewer tokens;
- pass every judge health check.

The bar is fixed in [docs/skill-bench.md](docs/skill-bench.md#strong-claim-fixed-before-held-out-v3). It may be tightened but is never loosened after seeing results. It was set for both Claude and Codex. While the Codex subscription is exhausted, the user narrowed it to Claude, judged by Opus.

**How it is measured**

- **Fresh frozen sets.** Each held-out set is written by an agent that has seen no results and no skill files, and is locked (`holdout-v*.lock.json`) before any run. A set is never tuned against. Fixes are developed on separate development tasks, and each round is judged on a new set.
- **pstack at full strength:** a pinned commit (6f131f13, 2026-10-15, through v12; 0.15.51 from the first weekly run), its per-runner model settings, its subagents on Claude, and its entry skill started as `/poteto-mode` (Claude) or named in the prompt (Codex).
- **Judging:** 4 runs per arm per task. A judge compares every pair in both orders, blind to which pack is which, with identical-pair, known-gap and re-test controls. The judge is from the other model family by default; Claude results from v4 on are judged by Opus, the same family, and are labelled that way.

**Results**

| Set (tasks) | Runner | Toolbox pooled win rate | Skills better | Tokens vs pstack |
| ----------- | ------ | ----------------------- | ------------- | ---------------- |
| v1 (8)      | Claude | 50%                     | 0 of 8        | 0.5×             |
| v1 (8)      | Codex  | 83%                     | 5 of 8        | 0.5×             |
| v2 (10)     | Claude | 67% (56–80%)            | 2 of 9        | 0.8×             |
| v2 (10)     | Codex  | 69% (44–89%)            | 1 of 8        | 0.4×             |
| v3 (18)     | Claude | 78% (61–91%)            | 2 of 9        | 0.9×             |
| v3 (18)     | Codex  | 62% (41–81%)            | 1 of 9        | 0.7×             |
| v4 (27)     | Codex  | 64% (46–81%)            | 2 of 9        | 0.5×             |
| v5 (27)     | Claude | 73% (59–85%)            | 2 of 9        | 0.8×             |
| v6 (27)     | Claude | **81% (69–91%)**        | 4 of 9        | 0.7×             |
| v7 (18)     | Claude | 75% (58–89%)            | 2 of 9        | 0.6×             |
| v8 (27)     | Claude | 64% (46–79%)            | 3 of 9        | 0.9×             |
| v9 (27)     | Claude | **85% (73–95%)**        | 6 of 9        | 1.2×             |
| v10 (27)    | Claude | **87% (77–95%)**        | 6 of 9        | 1.3×             |
| v11 (27)    | Claude | **83% (70–93%)**        | 2 of 9        | 1.1×             |
| v12 (27)    | Claude | **87% (75–96%)**        | 5 of 9        | 1.2×             |

- **Where toolbox leads.** On v3 Claude it was clearly better on hillclimb (24/1/7), code review (14/0/18) and CSS (26/1/1). On v4 Codex it led on hillclimb (28/3/17) and CSS (37/0/11).
- **Losses.**
  - **v4 Codex code review: 0/36/12.** The reviews stopped after the first blockers and missed findings, such as a guessable `Math.random()` token.
  - **v3 Codex babysit-pr: close to even.** On Codex, PR tasks were also harder than they should be: before the run-local `TMPDIR` fix, the offline mirror's CI could not pass for either pack.
- **Latest (v12, Claude, Opus judge).** Pooled **better**: 273/41/118, 87% (75–96%). Better on debugging (32/5/11), tdd (48/0/0), babysit-pr (39/4/5), probe (34/0/14) and CSS (35/0/13). Inconclusive on hillclimb (31/5/12; one run kept optimising past the target), refactor (18/6/24, mostly ties), workflow (15/1/32, 67% ties) and code review (21/20/7: a missed minimum-term refund rule on one task, and two runs that switched the branch during a read-only review). The required bar is not met. Hidden-check failures: 3 for toolbox, 4 for pstack. Tokens 1.2× pstack pooled, median per-skill ratio 1.0×. Round 12 fixes before v12 were refactor's rename scope, workflow's every-stored-form search and cut-over warning, debugging's per-part recompute, hillclimb's stop at a met target, probe's mechanism line and reconciliation, CSS's width sweep, and code review's boundary probes and severity order.
- **v11 (Claude, Opus judge).** Pooled **better**: 273/57/102, 83% (70–93%). Better on tdd (47/0/1) and babysit-pr (48/0/0). The other seven are inconclusive, each with most losses on one task: debugging 24/4/20 (both packs missed the same second fault), hillclimb 34/5/9, refactor 24/12/12 (renamed config keys nobody asked to rename), workflow 20/13/15 (a straggler left in a replace-everywhere job), probe 28/9/11, CSS 32/8/8 (checked phone and desktop widths only) and code review 16/6/26. The required bar is not met. Hidden-check failures: 11 for toolbox, 17 for pstack. Tokens 1.1× pstack (hillclimb 1.3×, down from 1.6×). Round 11 fixes before v11 were debugging's second-bug and self-consistency rules, probe's script-only figures and two-line verdict, tdd's qualifier and exact-output rules, and a hillclimb token cut.
- **v10 (Claude, Opus judge).** Pooled **better** again: 313/46/73, 87% (77–95%). Better on hillclimb (39/2/7), refactor (30/4/14), workflow (32/0/16), babysit-pr (46/2/0), CSS (44/1/3) and code review (34/6/8). Inconclusive on debugging (27/13/8), tdd (30/9/9) and probe (31/9/8), so the required bar is not met. Every skill loaded in 12 of 12 runs, tdd included (0 of 12 on v9), and no run loaded another skill's playbook. Hidden-check failures: 12 for toolbox, 22 for pstack. Tokens 1.3× pstack (hillclimb 1.6×, CSS now 0.9×).
- **v9 (Claude, Opus judge).** The first held-out set where the pooled verdict is **better**: 301/52/79, 85% (73–95%). Better on debugging (42/0/6), hillclimb (40/0/8), refactor (33/0/15), probe (44/1/3), CSS (40/6/2) and code review (29/3/16). Inconclusive on workflow (31/9/8) and babysit-pr (35/8/5); not better on tdd (7/25/16). The required bar (every skill better or saturated) is not met. Every skill loaded in 12 of 12 runs except tdd, which loaded in 0 of 12: its plain prompts never mentioned tests, so the loss is a triggering problem. Toolbox used 1.2× pstack's median tokens (1.7× on hillclimb and CSS), so the 0.8× token condition is also missed. Round 8–9 fixes before v9 were load-first descriptions, a visible final check, and per-skill fixes from v8's judge reasons, developed on development tasks only.
- **Earlier (v6, Claude, Opus judge, answers unseen by the tuning side).** Better on workflow (36/1/11), hillclimb (41/4/3), probe (38/7/3) and CSS (29/5/14). The other five skills lean toolbox but are inconclusive: debugging 32/9, tdd 28/5, code review 25/9, babysit-pr 23/12 and refactor 22/12. The bar is still not met: 81% pooled against 90% required, and not every skill is better. v7 (18 tasks, after round-6 fixes) came in at 75% pooled, with 2 of 9 skills better (hillclimb 28/0/4, CSS 14/0/18), at 0.6× tokens. That is within the noise of v6 and not an improvement: Claude results have plateaued at 73–81% since v3. v5 and v6 are Claude-only, judged by Opus (same family). The Codex runs wait for the Codex subscription limit to reset.
- **Latest (v8, Claude, Opus judge, 27 tasks, skills unchanged since v7).** 64% pooled (201/115/116), with 3 of 9 skills better: hillclimb (39/2/7), code review (38/4/6) and babysit-pr (36/6/6). tdd is not better (3/24/21). pstack's runs tested the new command end to end and had a reviewer try hostile input, and toolbox added an exit-code change nobody asked for. workflow (5/31/12) never loaded its skill, and its replies left out records that a fix changed without the user naming them. Debugging (16/15/17), refactor (16/14/18), probe (23/10/15) and CSS (25/9/14) are inconclusive. Tokens are 0.9× overall, with a median per-skill ratio of 0.8×, and the judge was healthy.
- **What changed between rounds.** Fixes came from judge reasons and were developed against development tasks only:
  - **Auto-invocation on Claude:** valid YAML frontmatter, and short trigger-first descriptions with example requests. Invocation went from 9 of 32 to 14 of 14 on development tasks.
  - **A reply check inside every skill:** a result must name a command that was run after the last edit.
  - **Before-and-after baselines** for refactors and perf work.
  - **Completeness sweeps** in code review.
  - **Hostile-input and platform-limit tests** in tdd.
  - **Lean execution.**
- **Bench defects found and fixed along the way:**
  - npm broke in sandboxes because of a Node symlink flag;
  - the workspace guard flagged heredocs, escaped quotes and unrecorded Codex working folders;
  - Codex shells had no writable temp folder;
  - pstack's explicit-only entry skill was sometimes refused when the prompt only named it;
  - fixture repositories inherited the host's commit signing, whose program the agent sandbox cannot reach, so no arm could commit (fixed before the v8 run).

**How the two differ.** pstack routes every task through one mode skill that loads principle skills. Toolbox keeps independent specialists that route by description. Only `workflow` and `orchestrate` compose them, and `workflow` copies a step playbook into the task list. Toolbox also ships automated gates that pstack does not have: skill audits, agent conformance suites, and this bench. The bench retires any skill that does not beat its baseline.

**Caveats**

- v1 and v2 have one task per skill; v3 has two and v4 and v5 three. A per-skill verdict needs every task's 4 runs per arm.
- Runs that read outside their workspace are excluded and re-run. A cell with fewer than 4 clean runs reports signal only.
- The agent that tunes toolbox sees each set's prompts and true answers when the set is handed over. For that reason, skills are committed before each set is frozen and stay unchanged until that set's results are in. Trigger examples are checked so that none echo a held-out prompt.

## Daily workflow

```bash
cd /path/to/toolbox   # your local clone
git pull
npx skills update -g
```

## Contributor bootstrap

```bash
# Node ≥ 22 (see package.json engines)
npm ci
npm run check

# Optional local hooks (install the tool once per machine, then per clone)
# brew install pre-commit   # or: pipx install pre-commit
pre-commit install          # runs npm test on commit
```

`npm run check` / `npm start` runs format, lint, typecheck, vitest unit fixtures, hub + skills audits, `validate:ci`, `agent:test`, and the production dependency audit (matches CI). `npm test` is the skill gate subset (unit + audits + validate:ci). `npm ci` pulls `@csark0812/skeleton` from the registry; for local dogfood only: `npm install ../skeleton` (do not commit the link).

### Agent suites

Portable agent conformance lives under [`agent-suites/`](agent-suites/). Suites prove **portable process contracts**, not consumer product workflows. Suite validation is credential-free:

```bash
npm run agent:test
```

Live dogfood runs Claude Code subscription sessions in isolated workspaces (`AGENT_TEST_RUNNER=codex` switches to Codex). Claude Code's sandbox needs `bubblewrap` and `socat` on Linux. Run:

```bash
npm run agent:test:live
```

Live runs execute 4 tests at once by default. Set `AGENT_TEST_WORKERS=<n>` to change that; lower it if runs start failing as infrastructure errors from subscription rate limits.

Use `node node_modules/@post-print/agent-test/dist/cli.js viewer --config agent-test.config.ts --port 4179` for the visual run viewer. Local traces are saved under `.agent-test/executions/`. See [`agent-suites/README.md`](agent-suites/README.md).

Toolbox owns portable process-contract behavior (`code-review`, `grill`, …). Consumer repos keep product-specific integration suites that mention local app paths, private docs, custom validation commands, or repo-specific overlays.

## Adding a skill

1. `npm ci` (needs `@csark0812/skeleton` for audit/CLI scripts)
2. Create `<slug>/SKILL.md` with `name`, a routing `description` ending in a `Not …` clause, and the `source-of-truth` + `doc-meta` comments
3. Register the slug everywhere the tests check:
   - `src/expected-skills.ts` (`kind`, `invocation`, `required`, `optional`)
   - `.skeleton/registry.md`
   - `skills-lock.json` (`computedHash` = SHA-256 of `SKILL.md`)
   - `skeleton.toml` `ownedSlugs` and `[scan].include`
   - `docs/tiers.md` and the Skills table above
   - explicit-only skills: `disable-model-invocation: true` plus `agents/openai.yaml`
4. Add an agent suite: `agent-suites/<slug>/claims.json`, `agent-suites/v2/<slug>.spec.ts`, and `migration-index.json` rows
5. If sharing ambient refs: edit `references/…`, link from the skill with a GitHub raw URL (`https://raw.githubusercontent.com/csark0812/toolbox/main/references/…`)
6. Stage changes (`git add`), then `npm test` (preferred) or `npm run audit:skills && npm run validate:ci`
7. Push → CI green → `npx skills update -g`

**Validation honesty:** `npm run validate:changed -- <skill-path>` runs the whole `audit skills` — skills suite rules are global. Rely on `npm test` / CI for skill edits. Hub docs (`README.md`, `docs/*`) are fine under `validate:changed`.

Skill-local links use relative paths. Shared contracts use `references/` raw URLs. Peer skill trees are not dependency targets; see [docs/tiers.md](docs/tiers.md).
