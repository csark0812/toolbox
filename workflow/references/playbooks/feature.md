# Feature

<!-- source-of-truth: workflow playbook for new or changed behavior built from a named data shape -->
<!-- doc-meta: owner=eng -->

**You own** the feature from intent to a reviewed change.

1. If intent or a consequential choice is unclear, settle it with grill. Skip when the request is already specific: `skip: intent is specific`.
2. Name the data shape and the structure that holds it (state machine, typed model, registry, reducer or union) before writing logic. Use model the domain from the engineering principles.
3. Build test-first with tdd, at the public functions and commands the request names.
4. Review the diff in a fresh context.
5. Verify the feature path end to end on its real surface.

**Reply contract:** the named data shape, what was built with its tests, review outcome, and how the feature was exercised.
