# Skill bench v3-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 9.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 10/7/15 | 59% | 0%–100% | 4 | 0 vs 0 | 177k vs 265k (0.7×) | 47s vs 68s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 24/1/7 | 96% | 79%–100% | 4 | 0 vs 0 | 537k vs 488k (1.1×) | 197s vs 138s (1.4×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 9/2/21 | 82% | 27%–100% | 4 | 4 vs 4 | 234k vs 293k (0.8×) | 90s vs 66s (1.4×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 7/9/16 | 44% | 0%–89% | 4 | 1 vs 1 | 514k vs 579k (0.9×) | 226s vs 270s (0.8×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 11/5/16 | 69% | 0%–100% | 4 | 0 vs 0 | 523k vs 537k (1.0×) | 112s vs 111s (1.0×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 19/1/12 | 95% | 33%–100% | 4 | 0 vs 2 | 476k vs 668k (0.7×) | 166s vs 180s (0.9×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 11/11/10 | 50% | 0%–92% | 4 | 0 vs 0 | 115k vs 121k (0.9×) | 28s vs 34s (0.8×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 26/1/1 | 96% | 79%–100% | 3 | 0 vs 0 | 196k vs 519k (0.4×) | 59s vs 156s (0.4×) | **signal only (3 runs per arm)** |
| code-review | full vs pack:pstack@poteto-mode | 14/0/18 | 100% | 100%–100% | 4 | 0 vs 0 | 190k vs 164k (1.2×) | 62s vs 54s (1.1×) | **better** |
| all tasks | full vs pack:pstack@poteto-mode | 131/37/116 | 78% | 61%–91% | 3 | 5 vs 7 | 323k vs 374k (0.9×) | 94s vs 101s (0.9×) | **signal only (3 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion inconclusive, tdd inconclusive, workflow inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft signal only (3 runs per arm))
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 53% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 92% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 59% (≥ 25% of pairs decided)
