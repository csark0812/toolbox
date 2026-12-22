# Record a decision

<!-- doc-meta: owner=eng -->

Write a settled term to the glossary, or a settled choice to an ADR. Formats: [glossary-format.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/domain-model/glossary-format.md) and [adr-format.md](https://raw.githubusercontent.com/csark0812/toolbox/main/references/domain-model/adr-format.md).

1. **Settled only.** If alternatives are still open, do not write. Ask the user to decide, or continue the dialogue.
2. **Known paths only.** Take the glossary and ADR locations from the project's `AGENTS.md` or docs. Ask if they are unknown.
3. Read the existing files. Update in place instead of adding a duplicate.
4. An ADR names at least one rejected alternative.
5. Write the record only. Do not implement the decision in this pass.

```markdown
## Domain model

**Artifact:** glossary | ADR | both
**Paths:** [repo-relative paths written]

### Summary

[1 to 3 lines]
```
