# Skill bench holdout-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 4.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full@workflow vs pack:pstack@poteto-mode | 10/2/4 | 83% | 31%–100% | 4 | 0 vs 0 | 229k vs 467k (0.5×) | 80s vs 107s (0.7×) | **inconclusive** |
| hillclimb | full@workflow vs pack:pstack@poteto-mode | 16/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 263k vs 769k (0.3×) | 116s vs 210s (0.5×) | **better** |
| babysit-pr | full@workflow vs pack:pstack@poteto-mode | 12/4/0 | 75% | 25%–100% | 4 | 4 vs 3 | 677k vs 211k (3.2×) | 165s vs 64s (2.6×) | **inconclusive** |
| tdd | full@workflow vs pack:pstack@poteto-mode | 15/1/0 | 94% | 63%–100% | 4 | 0 vs 0 | 736k vs 1350k (0.5×) | 228s vs 260s (0.9×) | **better** |
| refactor-companion | full@workflow vs pack:pstack@poteto-mode | 16/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 389k vs 585k (0.7×) | 134s vs 114s (1.2×) | **better** |
| probe | full@workflow vs pack:pstack@poteto-mode | 1/2/13 | 33% | 0%–100% | 4 | 0 vs 0 | 132k vs 231k (0.6×) | 52s vs 65s (0.8×) | **inconclusive** |
| workflow | full@workflow vs pack:pstack@poteto-mode | 14/0/2 | 100% | 100%–100% | 4 | 0 vs 0 | 311k vs 653k (0.5×) | 115s vs 173s (0.7×) | **better** |
| css-craft | full@workflow vs pack:pstack@poteto-mode | 5/2/9 | 71% | 0%–100% | 4 | 0 vs 0 | 136k vs 188k (0.7×) | 48s vs 49s (1.0×) | **inconclusive** |
| all tasks | full@workflow vs pack:pstack@poteto-mode | 89/11/28 | 89% | 72%–99% | 4 | 4 vs 3 | 291k vs 516k (0.6×) | 114s vs 115s (1.0×) | **inconclusive** |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 10/0/6 | 100% | 100%–100% | 4 | 0 vs 0 | 129k vs 467k (0.3×) | 52s vs 107s (0.5×) | **better** |
| hillclimb | full vs pack:pstack@poteto-mode | 16/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 225k vs 769k (0.3×) | 107s vs 210s (0.5×) | **better** |
| babysit-pr | full vs pack:pstack@poteto-mode | 12/4/0 | 75% | 25%–100% | 4 | 4 vs 3 | 332k vs 211k (1.6×) | 94s vs 64s (1.5×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 12/0/4 | 100% | 100%–100% | 4 | 0 vs 0 | 667k vs 1350k (0.5×) | 211s vs 260s (0.8×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 16/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 144k vs 585k (0.2×) | 74s vs 114s (0.7×) | **better** |
| probe | full vs pack:pstack@poteto-mode | 0/10/6 | 0% | 0%–0% | 4 | 0 vs 0 | 105k vs 231k (0.5×) | 44s vs 65s (0.7×) | **not-better** |
| workflow | full vs pack:pstack@poteto-mode | 15/0/1 | 100% | 100%–100% | 4 | 0 vs 0 | 292k vs 653k (0.4×) | 110s vs 173s (0.6×) | **better** |
| css-craft | full vs pack:pstack@poteto-mode | 4/4/8 | 50% | 0%–100% | 4 | 0 vs 0 | 111k vs 188k (0.6×) | 42s vs 49s (0.9×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 85/18/25 | 83% | 56%–100% | 4 | 4 vs 3 | 187k vs 516k (0.4×) | 79s vs 115s (0.7×) | **inconclusive** |

## Required bar for full@workflow: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive)
- ok judge healthy

## Strong claim for full@workflow: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: babysit-pr inconclusive, probe not-better, css-craft inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 49% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 80% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 71% (≥ 25% of pairs decided)
