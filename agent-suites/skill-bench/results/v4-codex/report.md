# Skill bench v4-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 9.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 24/3/21 | 89% | 43%–100% | 4 | 0 vs 0 | 152k vs 509k (0.3×) | 71s vs 108s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 28/3/17 | 90% | 65%–100% | 4 | 0 vs 0 | 465k vs 1270k (0.4×) | 207s vs 307s (0.7×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 19/7/12 | 73% | 19%–100% | 2 | 0 vs 0 | 204k vs 675k (0.3×) | 122s vs 139s (0.9×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 19/17/12 | 53% | 18%–86% | 4 | 0 vs 0 | 451k vs 836k (0.5×) | 189s vs 189s (1.0×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 1/8/39 | 11% | 0%–100% | 4 | 2 vs 0 | 324k vs 1138k (0.3×) | 140s vs 220s (0.6×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 27/14/3 | 66% | 28%–94% | 3 | 12 vs 10 | 393k vs 184k (2.1×) | 132s vs 67s (2.0×) | **signal only (3 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 11/4/33 | 73% | 0%–100% | 4 | 0 vs 0 | 102k vs 264k (0.4×) | 47s vs 66s (0.7×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 37/0/11 | 100% | 100%–100% | 4 | 0 vs 0 | 125k vs 323k (0.4×) | 58s vs 73s (0.8×) | **better** |
| code-review | full vs pack:pstack@poteto-mode | 0/36/12 | 0% | 0%–0% | 4 | 0 vs 0 | 246k vs 280k (0.9×) | 87s vs 92s (0.9×) | **not-better** |
| all tasks | full vs pack:pstack@poteto-mode | 166/92/160 | 64% | 46%–81% | 2 | 14 vs 10 | 253k vs 514k (0.5×) | 112s vs 120s (0.9×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion signal only (2 runs per arm), tdd inconclusive, workflow inconclusive, babysit-pr signal only (3 runs per arm), probe inconclusive, code-review not-better)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 48% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 78% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 62% (≥ 25% of pairs decided)
