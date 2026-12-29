# Prototype

<!-- doc-meta: owner=eng -->

A throwaway artifact that answers **one** design question that talk cannot settle. It is not production work, test-first work or debugging.

1. **State the question and mode before any code.** The question is falsifiable. The mode is `throwaway` unless `keep-skeleton` is justified up front.
2. **Pick a branch.**
   - **Logic** ("does this state model feel right?"): a tiny terminal or REPL app. Print the full relevant state after every transition. Use the hard edge cases from the question, not only the happy path.
   - **UI** ("what should this look like?"): several radically different variants of one surface, switchable by a URL parameter, toggle or tab. Show full state after each interaction. Follow the project's routing.
3. **Keep it rough.** One command to run, on whatever the project already uses. No tests, no polish, minimal error handling.
4. **End with promote or discard.** Never let a spike slide into production without the user's consent.

```markdown
## Prototype

**Question:** [one line]
**Mode:** throwaway | keep-skeleton
**Run:** `[one command]`

### Verdict

[what we learned: promote, discard, or more dialogue]
```
