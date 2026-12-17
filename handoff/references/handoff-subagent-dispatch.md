# Handoff subagent dispatch

<!-- doc-meta: owner=eng -->

Member recipe for **channel:artifact** only. The member prompt below is itself a brief; a `channel:brief` handoff uses the brief shape in [output.md](output.md) instead. Spawn one host **Task** (`generalPurpose`). Output shape → [output.md](output.md). Pack vocabulary → [process-skill-composition.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/v2/process-skill-composition.md). **Not** user `channel:prompt`.

## Dispatch plan

```markdown
Task: Handoff · channel:artifact · Pack:[pack] · Goal:[slug]
Classification: handoff
Parent model: [Auto | named]

Members:

- generalPurpose · model=inherit-auto · stance=compact: redact, write file, return path stub

Synthesis: paste stub only — never paste artifact body in chat
```

Under Auto parent, omit the Task `model` argument (`inherit-auto`).

## Member prompt

```
Member 1/1 · handoff · stance=compact

Write handoff artifact per handoff/references/output.md — omit empty sections.

Target workspace: [abs path]
Path: [target]/_agent/handoffs/[filename].md

Coordinator summary (claims only):
[bullets: state, pointers, blockers/failed/next if any]
Receiver skill: [skill the next session loads first, or none]

Rules: redact secrets, mkdir -p, pointers not bodies, no invented progress
Return: path, Goal, Skill, Start with
```

## Context asymmetry

Member gets coordinator summary — not full parent chat when avoidable.
