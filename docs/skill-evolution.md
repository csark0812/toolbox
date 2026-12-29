# Skill evolution

<!-- source-of-truth: the loop that turns a problem in real use into a tested change to a skill or an always-on rule. -->
<!-- doc-meta: owner=eng -->

How a problem in real use becomes a tested change to the toolbox. Read this before you add, reword or retire a skill or an always-on rule. A person starts each round and approves each merge. Nothing here edits a skill by itself.

1. [Feedback](feedback.md) and [task outcomes](task-outcomes.md) record what went wrong.
2. A review of them, or the user, names one thing worth testing.
3. The steps below test it and end in a draft pull request, or in "nothing worth changing".

## Steps

1. **Pick one problem.** It came up in at least two sessions, or once with a serious result. Read the real requests behind it. A count alone is a lead, because the detectors guess from keywords. Say what the round will cost and get a yes before a long run.
2. **Choose where the fix goes.** Look at what loaded in those sessions.
   - No skill loaded, and one should have: change its `description` or its line in [`hooks/skill-routing.md`](../hooks/skill-routing.md).
   - No skill fits, and it can happen on any request: an always-on rule in that file. Every session pays for it.
   - A skill loaded and did not prevent it: change that skill.
   - A script, hook or lint rule can check it: build that instead of writing text.
3. **Build the test from real requests.** Take 4 to 6, and set at least 2 aside as unseen. For each, write down what a good result contains before any run, as checks a script or a blind grader can apply. Keep them where the agents under test cannot read them. Measure what the skill is for: for tests, plant bugs and count the ones they miss, because "the code works" was true with and without the skill.
4. **Run without the skill first.** If plain Claude passes, stop: there is nothing to fix, or the skill can be retired. If the problem does not come back, stop too.
5. **Write the change.** Name one specific check, say when to make it, and say what to do when it fails. Make the smallest edit, and cut a line for each one you add when you can.
   - Works: "When the tests pass, reread the changed files. For each mistake a later edit could make, find the test that would fail. Where none does, add one."
   - Does not: "Write thorough, high-quality tests."
   - A second look at the finished work beat more advice at the start.
   - A limit on length drops real findings unless the text says where the smaller ones go.
6. **Compare.** Run the old text and the new text on the same requests, at least twice each, with fresh agents. Grade without knowing which is which. Report the cost beside the result.
7. **Confirm on the unseen requests**, running the old text again too. Do not edit the wording after this. If you must, take new requests.
8. **Keep or drop.** Open a draft pull request only when the new text wins on the unseen requests, or ties with less text. Otherwise drop it and write down what was tried. After two rounds with no gain, stop.

The [skill bench](skill-bench.md) runs step 4 and grades it blind. It has no arm for a skill's previous text, so step 6 needs separate runs of the two versions.

## Record

Put this in the pull request: the problem, the wording before and after, runs per version, results on practice and unseen requests, cost, and what was not tested. Add a line to the migration notes in [tiers](tiers.md) when a skill is retired or cut down.

This repository is public. Never commit requests, lessons or results that show private work. Keep them outside the repository, and give counts and made-up examples here.

## Do not

- Pick or accept a change from live outcomes alone. There are too few tasks per skill to show a difference.
- Treat one run, or one grader, as proof.
- Let an agent under test see the checks, the other version, or an earlier run.

## Related

- [Skill usage analytics](skill-usage.md)
- [Agent suites](../agent-suites/README.md), for offline checks that a skill still says what it must
- [Skill organization ablations](skill-organization-ablations.md)
