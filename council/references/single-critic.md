# Single critic

<!-- doc-meta: owner=eng -->

One adversarial pass over a **written artifact** (a path, or a paste or draft in the thread) by the coordinator, with no members. Use it for a second opinion or critique when the user does not ask for several views.

## Gate

- Only fuzzy intent and nothing written: stop, and ask for the text or suggest design dialogue.
- A bare "second opinion" with no angle: ask once what to pressure. Do not silently pick premises and completeness.

## Run

1. **Invent lenses from the ask.** Kebab-case, each with a one-line kill mandate. Never filler lenses. When the ask is narrow, one lens is enough.
2. **Apply every lens in one pass.** Do not spawn members.
3. **Anchor each claim** to an artifact section, draft heading or premise. Tag anything unanchored `drift` and leave it out of the conclusion.
4. **Synthesize** into the summary below. Be direct; no softening filler. Cite paths, lines or draft headings in action items.

Worked examples, not a cast menu:

| Ask                                                 | Mode                       | Example lenses                                    |
| --------------------------------------------------- | -------------------------- | ------------------------------------------------- |
| "Did I miss anything?" on a short draft             | single-pass                | `completeness`                                    |
| "Are the premises wrong?"                           | single-pass                | `premises`                                        |
| "Pressure-test readiness" and the user says council | council, a member per lens | `premises`, `completeness`, optional defender     |
| "Focus group" on a visual or brand plan             | council, a member per lens | `brand-fit`, `craft`, `job-fit`, not completeness |

The planning `verify.md` checklist applies only to a readiness or gaps-shaped `completeness` lens.

While deciding, check what is solid, gaps, hidden dependencies, risky assumptions, and scope. Keep those notes internal, and fold what the user needs into the bottom line and action items.

## Summary for the user

```markdown
## Second opinion summary

**Artifact:** [path or title]
**Mode:** [single-pass | council]
**Lenses:** [invented kebab-case lenses]
**Bottom line:** [one short paragraph: the design holds, holds with edits, or reopen dialogue on X]

### Action items

- [concrete next step, or "None: ready to implement"]
```
