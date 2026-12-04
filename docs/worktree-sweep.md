# Worktree sweep

<!-- source-of-truth: how stale agent git worktrees are found, removed, or held for a person. -->
<!-- doc-meta: owner=eng -->
<!-- review-deps: paths=scripts/worktree-sweep.mjs,scripts/lib/worktree-sweep.mjs -->

Agents create a git worktree per task and often leave it behind. Each one can hold gigabytes of build output, so a few dozen fill a disk. `npm run sweep:worktrees` finds every linked worktree of every repository under `~/Repositories` and sorts it into one of four groups.

| Group  | Rule                                                                                                                                  | With `--apply`                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| keep   | Active within the idle window (default 3 days), locked, or the working directory of a running process                                 | Nothing                                                                                        |
| remove | Idle, with no uncommitted change, no ignored file outside build output, and no commit that only a detached HEAD can reach             | `git worktree remove`, then `git worktree prune`. The branch stays                             |
| hold   | Idle, but removal would lose something: an uncommitted change, an ignored local file such as `.env` or `.data/`, or a detached commit | Clears ignored build output (`ios/build`, `android/build`, …); lists the worktree for a person |
| prune  | The worktree's directory is already gone                                                                                              | `git worktree prune`                                                                           |

Activity is the newest modification time of the worktree directory and of its `HEAD`, `index` and reflog. The sweep reads status with `--no-optional-locks`, so it does not refresh the index and does not reset that clock.

Build output, dependency folders and agent tooling output (`node_modules`, `build`, `Pods`, `.skeleton`, `.agent-test`, `test-results` and similar) count as regenerable. Any other ignored path counts as local data. A worktree with local data is held, because that file may be the only copy.

## Commands

| Command                                                  | What it does                                     |
| -------------------------------------------------------- | ------------------------------------------------ |
| `npm run sweep:worktrees`                                | Dry run: print what would happen                 |
| `npm run sweep:worktrees -- --apply`                     | Remove, prune, and clear caches                  |
| `npm run sweep:worktrees -- --idle-days 7 --root ~/work` | Change the idle window or the roots (repeatable) |
| `npm run sweep:worktrees -- --no-sizes`                  | Skip `du`, which is the slow part                |

Each run writes `last.md`, `last.json` and a dated JSON report to `~/.toolbox/worktree-sweep/` (`TOOLBOX_SWEEP_DIR` overrides it). The exit code is 1 when any repository or worktree reported an error. The script needs only Node 22 and git, so it can run from a fetched copy without `npm ci`.

## Scheduling

A weekly scheduled Claude task runs the sweep with `--apply` on the Mac and reports the held worktrees, with a short summary of the unsaved work in each. It never removes a held worktree; a person decides. Sizes are apparent sizes from `du`; APFS clones share blocks, so the free-space change in the applied report is the real saving.
