# Skill bench weekly-2026-12-06-holdout-v12

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 31/12/5 | 72% | 33%–100% | 4 | 0 vs 0 | 356k vs 330k (1.1×) | 68s vs 59s (1.2×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 26/3/19 | 90% | 67%–100% | 4 | 0 vs 0 | 332k vs 568k (0.6×) | 136s vs 123s (1.1×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 17/6/25 | 74% | 0%–100% | 4 | 0 vs 0 | 594k vs 729k (0.8×) | 339s vs 254s (1.3×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 48/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 418k vs 472k (0.9×) | 143s vs 228s (0.6×) | **better** |
| workflow | full vs pack:pstack@poteto-mode | 21/10/17 | 68% | 27%–100% | 4 | 0 vs 1 | 628k vs 810k (0.8×) | 114s vs 143s (0.8×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 37/7/4 | 84% | 52%–100% | 4 | 0 vs 3 | 923k vs 1160k (0.8×) | 196s vs 192s (1.0×) | **better** |
| probe | full vs pack:pstack@poteto-mode | 37/3/8 | 93% | 73%–100% | 4 | 0 vs 0 | 243k vs 214k (1.1×) | 47s vs 44s (1.1×) | **better** |
| css-craft | full vs pack:pstack@poteto-mode | 33/5/10 | 87% | 50%–100% | 4 | 1 vs 4 | 391k vs 397k (1.0×) | 87s vs 80s (1.1×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 28/16/4 | 64% | 18%–100% | 4 | 0 vs 1 | 237k vs 297k (0.8×) | 53s vs 63s (0.8×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 278/62/92 | 82% | 70%–92% | 4 | 1 vs 9 | 376k vs 461k (0.8×) | 114s vs 121s (0.9×) | **better** |

## Required bar for full: not met

- ok pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion inconclusive, workflow inconclusive, css-craft inconclusive, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 48% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 86% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 79% (≥ 25% of pairs decided)
