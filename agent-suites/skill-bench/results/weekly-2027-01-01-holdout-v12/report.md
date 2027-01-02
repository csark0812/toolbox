# Skill bench weekly-2027-01-01-holdout-v12

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fix-bug | full vs pack:pstack@poteto-mode | 32/10/6 | 76% | 30%–100% | 4 | 0 vs 0 | 251k vs 423k (0.6×) | 61s vs 90s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 19/6/23 | 76% | 43%–100% | 4 | 0 vs 0 | 335k vs 595k (0.6×) | 153s vs 175s (0.9×) | **inconclusive** |
| refactor-companion | full vs pack:pstack@poteto-mode | 12/10/22 | 55% | 0%–100% | 3 | 0 vs 0 | 517k vs 678k (0.8×) | 170s vs 238s (0.7×) | **signal only (3 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 48/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 560k vs 412k (1.4×) | 218s vs 315s (0.7×) | **better** |
| workflow | full vs pack:pstack@poteto-mode | 30/11/7 | 73% | 20%–100% | 4 | 3 vs 1 | 528k vs 663k (0.8×) | 145s vs 163s (0.9×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 16/20/12 | 44% | 5%–91% | 4 | 0 vs 0 | 691k vs 1168k (0.6×) | 190s vs 243s (0.8×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 6/17/25 | 26% | 0%–65% | 4 | 0 vs 0 | 144k vs 176k (0.8×) | 38s vs 51s (0.8×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 17/19/12 | 47% | 15%–84% | 4 | 4 vs 3 | 321k vs 388k (0.8×) | 96s vs 92s (1.0×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 28/8/12 | 78% | 47%–100% | 4 | 0 vs 0 | 166k vs 237k (0.7×) | 53s vs 67s (0.8×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 208/101/119 | 67% | 52%–81% | 3 | 7 vs 4 | 322k vs 460k (0.7×) | 120s vs 143s (0.8×) | **signal only (3 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: fix-bug inconclusive, hillclimb inconclusive, refactor-companion signal only (3 runs per arm), workflow inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 47% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 84% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 72% (≥ 25% of pairs decided)
