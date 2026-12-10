# Skill bench r1-v13

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 35/7/6 | 83% | 41%–100% | 4 | 0 vs 2 | 295k vs 310k (1.0×) | 64s vs 54s (1.2×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 26/10/12 | 72% | 27%–100% | 4 | 0 vs 0 | 471k vs 1000k (0.5×) | 189s vs 226s (0.8×) | **inconclusive** |
| refactor-companion | full vs pack:pstack@poteto-mode | 36/4/8 | 90% | 65%–100% | 4 | 0 vs 4 | 292k vs 403k (0.7×) | 68s vs 84s (0.8×) | **better** |
| workflow | full vs pack:pstack@poteto-mode | 13/13/22 | 50% | 0%–100% | 4 | 4 vs 4 | 409k vs 484k (0.8×) | 73s vs 91s (0.8×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 34/4/10 | 89% | 59%–100% | 4 | 0 vs 0 | 250k vs 210k (1.2×) | 52s vs 44s (1.2×) | **better** |
| tdd | full vs pack:pstack@poteto-mode | 34/12/2 | 74% | 20%–100% | 4 | 3 vs 0 | 463k vs 405k (1.1×) | 131s vs 264s (0.5×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 32/8/8 | 80% | 37%–100% | 4 | 1 vs 0 | 1020k vs 1200k (0.9×) | 195s vs 196s (1.0×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 8/1/39 | 89% | 33%–100% | 4 | 0 vs 1 | 238k vs 372k (0.6×) | 64s vs 103s (0.6×) | **saturated** |
| code-review | full vs pack:pstack@poteto-mode | 35/8/5 | 81% | 52%–100% | 4 | 0 vs 5 | 200k vs 225k (0.9×) | 46s vs 51s (0.9×) | **better** |
| all tasks | full vs pack:pstack@poteto-mode | 253/67/112 | 79% | 65%–91% | 4 | 8 vs 16 | 311k vs 389k (0.8×) | 71s vs 89s (0.8×) | **better** |

## Required bar for full: not met

- ok pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb inconclusive, workflow inconclusive, tdd inconclusive, babysit-pr inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 49% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 84% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 74% (≥ 25% of pairs decided)
