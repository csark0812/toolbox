# Skill bench v5-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 10.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 18/22/8 | 45% | 0%–100% | 4 | 0 vs 0 | 232k vs 320k (0.7×) | 57s vs 75s (0.8×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 33/8/7 | 80% | 47%–100% | 4 | 1 vs 2 | 829k vs 804k (1.0×) | 297s vs 228s (1.3×) | **inconclusive** |
| refactor-companion | full vs pack:pstack@poteto-mode | 21/12/15 | 64% | 14%–100% | 4 | 0 vs 0 | 255k vs 350k (0.7×) | 104s vs 112s (0.9×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 23/9/16 | 72% | 30%–100% | 4 | 4 vs 4 | 629k vs 732k (0.9×) | 272s vs 299s (0.9×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 25/8/15 | 76% | 34%–100% | 4 | 0 vs 0 | 367k vs 499k (0.7×) | 94s vs 109s (0.9×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 43/2/3 | 96% | 78%–100% | 4 | 12 vs 12 | 494k vs 766k (0.6×) | 184s vs 193s (1.0×) | **better** |
| probe | full vs pack:pstack@poteto-mode | 27/11/10 | 71% | 41%–95% | 4 | 0 vs 0 | 118k vs 150k (0.8×) | 38s vs 40s (0.9×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 18/11/19 | 62% | 22%–100% | 4 | 0 vs 0 | 293k vs 378k (0.8×) | 86s vs 103s (0.8×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 32/7/9 | 82% | 54%–100% | 4 | 0 vs 0 | 139k vs 168k (0.8×) | 51s vs 58s (0.9×) | **better** |
| all tasks | full vs pack:pstack@poteto-mode | 240/90/102 | 73% | 59%–85% | 4 | 17 vs 18 | 301k vs 386k (0.8×) | 96s vs 107s (0.9×) | **better** |

## Required bar for full: not met

- ok pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb inconclusive, refactor-companion inconclusive, tdd inconclusive, workflow inconclusive, probe inconclusive, css-craft inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 52% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 91% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 76% (≥ 25% of pairs decided)
