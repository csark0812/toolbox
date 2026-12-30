# Skill tiers

<!-- source-of-truth: skill tier assignment across the agent harness ecosystem. -->
<!-- doc-meta: owner=eng -->

Assign each skill to exactly one **group**. Update when adding skills.

## Skill groups

Every toolbox skill is either an **orchestrator** (agent-to-agent plumbing) or a **process** skill (what the work means in natural language).

**Composition:** Skills are adjacent, independently complete roles. Descriptions route by user intent. Layered prompts apply multiple contracts to the same `Slice` or `Artifact`. Declared orchestration may invoke companions; specialists stay independently complete. Shared vocabulary and dependency rules → [process-skill-composition.md](../references/v2/process-skill-composition.md).

### Orchestrators — agent-to-agent (A2A)

Define **how agents and sessions connect**: independent council members and durable multi-unit programs. Process skills stay atoms. Multi-agent depth requires attaching **council**.

| Slug            | A2A role                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **council**     | A cast picked to fit the ask (attackers, designers, users, each affected side) argues it separately; the lead checks, decides and answers |
| **orchestrate** | Explicit durable multi-unit programs with exclusive ownership and recovery                                                                |

Process skills keep their own craft and final output contracts.

### Process skills — atoms

Each process skill is an **atom**: entry gate → non-negotiables → workflow → exit artifact → non-goals (frontmatter `Not …`). A short skill can fold the middle parts into plain steps, and keep its entry gate in the description. Atoms stack on overlapping **Slice** / **Artifact** / **Seam** without naming siblings.

| Slug                    | Atom (natural language)                                                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **grill**               | Settle the choices that shape a feature, change or idea with a few questions, then write the plan                                                                |
| **taste**               | Pages and screens that are clear at a glance and have character, with a screenshot look-and-fix loop                                                             |
| **smooth-states**       | Films a running page and checks every frame for jumps, flashes and chained loaders                                                                               |
| **swatches**            | Side-by-side rendered options (whole directions or one variable) for the user to pick in chat; keeps a pick record                                               |
| **fix-bug**             | Reproduce and diagnose reported failures; repair a demonstrated cause when authorized and verify the affected surface                                            |
| **tdd**                 | Test-first build that leaves tests able to catch a later break in new rules or in what the edited code already did                                               |
| **split-commits**       | Typed only: coordinate ownership, group and validate ready dirty-work changes, obtain batch approval, and preserve unfinished work while creating local commits. |
| **retro**               | Explicit session retrospective: recommend evidence-backed improvements to the agent's environment; keep source files read-only.                                  |
| **lessons**             | Typed only: record what the user disliked, list past lessons, or delete one.                                                                                     |
| **hillclimb**           | Target-driven metric loop: frozen harness, stop predicate, one hypothesis per attempt, keep or revert in full                                                    |
| **user-flow-checks**    | Typed only: create or maintain an executable consumer verification recipe and run it                                                                             |
| **write-docs**          | Typed only: write or revise technical documents around the reader task                                                                                           |
| **plain-english**       | Explicit constrained plain-English rewrite that preserves meaning and uncertainty                                                                                |
| **quantum-safe-crypto** | Inventory public-key crypto, rank harvest-now and long-lived-key exposure, and migrate to ML-KEM and ML-DSA in small PRs after approval                          |

## Process SSOT (`toolbox/`)

This repo is the public home for process and orchestrator skills. Install them **user-level** with `-g` (ownership/install norm — not a CI pin or lockfile). Product repos should not vendor those skill folders.

| Tier                    | Where                             | Install                          |
| ----------------------- | --------------------------------- | -------------------------------- |
| Process + orchestrators | this repo (`csark0812/toolbox`)   | Global only (`-g`) for engineers |
| Private prefs           | separate global install (unnamed) | Global only                      |
| Product + standards     | consumer repo skill dirs          | In-repo only                     |

Private preference skills live in a separate global install outside this repo. Do not name that other home from hub docs here.

Soft-default planning recipes stay out of skill trees — hosted here as a **copyable template** under [`templates/planning-soft-default/`](../templates/planning-soft-default/) + [`templates/soft-default-planning.md`](../templates/soft-default-planning.md). After opt-in they live in the consumer (a consumer-local skill **or** project docs). Not a process skill installed by `--skill '*'`. Fail-loud stubs stay ambient; see [github-ambient-refs-validation.md](github-ambient-refs-validation.md).

Shared ambient refs live in [`references/`](../references/) and are opened from skills via GitHub raw URLs (network required).

### Install (global only)

```bash
# Process / orchestrators — user-level (`*` = registered skill slugs only)
npx skills add csark0812/toolbox --skill '*' -g --agent cursor claude-code codex -y
npx skills update -g

# Optional in a consumer: skeleton audit scaffolding only (does not install toolbox skills)
npm install -D @csark0812/skeleton
npx skeleton init --skills
```

- **toolbox** — process skill content SSOT (this repo); engineers install with `-g`
- **skeleton** — validates docs, registries, and skill links; `init --skills` sets up audit scaffolding; it does not install toolbox skills
- **Consumer-local skills / docs** — product docs and soft-default planning recipes after opt-in — **consumer repos only**

Install destinations (where agents look): Cursor project → `.agents/skills/` (global → `~/.cursor/skills/`); Claude Code project → `.claude/skills/` (global → `~/.claude/skills/`); Codex project → `.agents/skills/` (global → `~/.codex/skills/`). Toolbox **process** skills go in **Global**. Project skill dirs are for consumer product/standards skills (and planning overlays), not vendored toolbox process copies.

**Clone dogfood:** project sync of toolbox process skills is allowed **only inside this toolbox clone** while authoring — not a consumer install path.

Process SSOT updates via global install / this repo — not “edit installed copies in a consumer.” Consumer-local skills and project docs carry product-local context.

### Migration (2026-08) — ownership cut

Existing project-scoped `--copy` trees of toolbox process skills keep loading until removed. Hub no longer recommends that path.

1. **Remove** vendored copies of registered toolbox skill slugs under project skill dirs (do not keep dual project+global process installs).
2. Engineers **reinstall** via global `-g`.
3. **Keep** consumer product / standards / planning-overlay skills in-repo. Soft-default planning skills are consumer-owned, not toolbox process skills.
4. Leftover project-scoped toolbox process copies are **unsupported** as a taught path after this framing lands.

Consumer cleanup PRs (delete vendored dirs in other repos) are separate — this hub only teaches the recipe.

### Migration notes (skill taxonomy)

**Plain names (2026-12):** Seven skills got names that say what they do: evidence-based-debugging is now **fix-bug**, create-bounded-commits **split-commits**, technical-writing **write-docs**, strict-english **plain-english**, pq-crypto-audit **quantum-safe-crypto**, verification **user-flow-checks** and feedback **lessons** (Claude Code has its own `/feedback` and `/verify`). The notes below use the old names. Usage records keep the name they were made with; [`renamed-skills.mjs`](../scripts/lib/renamed-skills.mjs) maps old to new when they are read, so add any later rename there. The five always-on rules in [`hooks/skill-routing.md`](../hooks/skill-routing.md) are named too.

**Atomic composition (2026-09):** Peer skills are not runtime dependencies. Compose through discriminating descriptions, layered prompts, shared state, and the ambient [composition contract](../references/v2/process-skill-composition.md).

**Fewer listed skills (2026-12):** Retired **second-opinion** (now a single pass in council), **domain-model** and **prototype** (now lines in grill). **create-bounded-commits**, **technical-writing** and **verification** run only when typed. A week of real use showed no automatic calls to any of them, and a shorter list keeps other descriptions from being cut.

**Probe (2026-12):** Retired. In 14 small Opus change requests, the toolbox caught every wrong reason, and probe loaded in only one of them. The always-on rule to check the user's claim and evidence-based-debugging cover it. Claude answers a plain "is this right?" question without a skill.

**Shorter evidence-based-debugging (2026-12):** Cut from 861 words to about half. On 18 bugs, Opus fixed the reported bug every time with the old text and without the skill. The old text changed two habits: fixing a second documented fault in the same code (6 of 6 against 1 of 6) and showing the new tests fail first (13 of 14 against 8 of 14). The short text keeps those, the repair gate and the two-try stop.

**Shorter tdd (2026-12):** Cut from about 1,060 words to about 410, and its three references removed. Opus's code was correct with the old text, the new text and no skill. The skill changes the tests it leaves: on 12 changes, separate agents planted 168 realistic bugs, and the tests written with the old text missed 14 while those written with the new steps missed 11. On the six changes also run without the skill, 17 of 96 were missed, against 9 and 8. Each version ran once per change. The entry gate, the mocking rule and the proof line were added after those runs.

**tdd covers old behaviour first (2026-12):** Step 1 now asks for tests of what the code already does, before editing it. Separate agents planted bugs in old behaviour after each run; the numbers are how many the run's tests missed, with two runs per change unless noted. On six new changes, the current step 1 (go through the code line by line and name the test for each piece) missed 21 of 120. On the six changes used to write it, tdd without the step missed 59 of 120, a first wording ("list what it does today that no test checks") missed 41, and a draft of the current one missed 20. That last figure was partly luck: on a harder set of six, the same draft missed 27 of 120 and then 20 of 60 when repeated once per change, and the current step 1 missed 44 of 120. The next entry has the figures with today's step 6. On four other new changes the first wording missed 16 of 80 and the draft 11. The draft cost about 4,000 to 5,000 more tokens of context per change than the first wording, and more time. A script that broke the code one piece at a time and listed what no test noticed missed 17 of 120 on the first six, but took more than twice as long, so it was left out. Three more wordings were tried: the best, a list written down before editing, missed 28 of 120 on the harder six but 19 of 120 on the six new changes, no real gain over 21, so none was kept. Bugs in new behaviour missed on the six new changes: 9 of 72. The limit for long files and "at a public function or command" were added after the draft runs, and are in the current step 1's numbers.

**tdd takes a second look at the end (2026-12):** Step 6 used to ask for a list of likely later bugs. It now asks for a second pass over the finished change and its tests, trying a mistake in the code where it isn't clear that a test would catch it. Measured the same way, on the same harder six and six other changes, two runs each: 38 of 240 old-behaviour bugs missed, against 65 with the old step 6 (26 against 44 on the harder six, 12 against 21 on the other six), so expect about one in six to get through. Eight of the twelve changes did better, four tied. The two versions ran at different times, and the other six had already been used once to compare step 1 wordings. New-behaviour bugs missed: 10 of 143 against 13 of 144. It costs about 5,000 more tokens of context per change. A second Claude that got only the finished change did a similar job (7 of 120 missed on the other six, from 21) but costs a whole extra session, so it was left out. Added after the runs, so not measured: undoing each trial edit by hand and checking the diff, deleting only code the change added, and what to do with a real bug found on the way.

**Council + ownership (2026-09):** Retired **subagents** and **iterate**. **Council** owns task-persona design, interaction choice, real member runs, and synthesis. Cross-session transfer stayed with **handoff**, retired 2026-12.

**Crystallize (2026-08):** Retired — use [**grill**](../grill/SKILL.md) to clarify fuzzy intent or pressure-test a concrete design.

**Code-review (2026-12):** Retired. In 24 blind-graded Opus reviews of six merged pull requests, reviews with the skill found as many serious problems as reviews without it (53% and 52%), fewer minor ones (34% and 45%), and took about 20% longer. A second independent review helped more: two reviews without the skill found 64% of the serious problems. Skeleton owns the pull request review flow.

**Refactor-companion (2026-12):** Retired. On ten refactors in a real repository, Opus did as well without it, and it stopped at a rename that broke a naming rule either way. The always-on rules cover reuse.

**Babysit-pr (2026-12):** Retired. In 20 Opus runs on four pull request jobs (fix conflicts, red CI with review comments, "is it ready?", automerge), Opus fixed the same things without it. Asked to automerge a draft, it stopped at the draft both times with the skill and finished both times without it. The skill's status script counted a skipped check as unfinished, and every one of 20 recent PostPrint pull requests had skipped checks. Its one gain was a reply on the review thread that was left for later. In three weeks it loaded for 1 of 59 asks. The host's pull request monitor and the always-on rules cover the job.

**Handoff (2026-12):** Retired. On three half-done jobs, 12 Opus handoffs were each picked up by a fresh agent, and every one finished with all hidden checks passing, with or without the skill. Both carried every key fact and leaked no secret; with the skill the message was about a fifth longer. The routing index still asks a brief to name the skill that fits. Not tested: handing off a very long session.

**Workflow (2026-12):** Retired, with its playbooks. On messages holding 3 to 12 separate jobs, and on picking up another session's unfinished work, Opus dropped no ask with or without it (18 runs, graded blind). Usefulness was 4.2 of 5 with it and 4.3 without, at the same context size. Lists stay whole without a skill; **orchestrate** still covers an explicitly requested multi-unit program.

**Review-walkthrough, branch-status and i-need-help (2026-12):** Retired. Opus did as well or better without each (26 small runs, graded blind). Explaining two real branches: usefulness 4.3 of 5 with **review-walkthrough** and 4.8 without, and both caught the one line that did not belong. Mapping a repo's branches and PRs: every fact right either way, 4.0 with **branch-status** and 4.7 without. Tasks where two tries had already failed: 3.5 with **i-need-help** and 4.7 without, because the skill stopped it from reading the error or the code before asking. Claude still stopped and asked without it. The stop rules in **evidence-based-debugging** and **hillclimb** stay.

**Council (2026-12):** Rewritten from a skill with five references to one page, for how it is really used: 119 asks, most of them about plans, open choices and research, with pull requests a minority. The cast comes from the ask: attackers for security, designers for UX, the users themselves for "is this confusing", and each affected side for a mixed decision. Graded blind on Opus on six asks (security, UX, confusing commands, a mixed decision and two plans; 12 gradings), it ranked above the old skill in 11 and named about as many known points (80% against 81%) in a fifth fewer words. The text was adjusted after seeing results on all six. On five real asks it had never seen, with keys written before the runs, it won three and lost two (9 of 15 gradings, 78% of known points against 76%, a sixth fewer words): expect a clearer answer, not a deeper one. A live run then showed the lead hinting at its own suspicions in the briefs and answering before the members had replied, so the lead now writes the briefs before it studies the work and says only that members are running. In seven live runs after that, no brief named a fault from the code and no verdict came early, but four runs still posted a finding before every member had replied. Not tested: other models.

**User-level process SSOT (2026-08):** Process skills install global-only for engineers; product repos own product + standards skills; prefs unnamed from this hub.

## Product + standards (consumer repos)

Stay in each project's skill directory — not synced from toolbox. Typical examples: product domain skills, deployment/ops playbooks, framework or stack helpers, issue-tracker or PR conventions, design-system skills, and planning overlays after soft-default opt-in.

## Skeleton (`skeleton/` → SSOT audit CLI)

Published npm package for docs/skill registry validation. See [skeleton](https://github.com/csark0812/skeleton). The package skill lives in the skeleton repo (`skeleton/SKILL.md`); do not expect a `skeleton/` tree inside this toolbox checkout. `npx skeleton init --skills` sets up audit/registry scaffolding only — it does not install toolbox process skills.
