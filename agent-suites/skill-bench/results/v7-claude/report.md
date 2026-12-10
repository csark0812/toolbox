# Skill bench v7-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 2.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 17/9/6 | 65% | 13%–100% | 4 | 0 vs 0 | 195k vs 280k (0.7×) | 43s vs 62s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 28/0/4 | 100% | 100%–100% | 4 | 0 vs 0 | 903k vs 714k (1.3×) | 294s vs 177s (1.7×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 8/6/18 | 57% | 13%–100% | 4 | 1 vs 0 | 177k vs 212k (0.8×) | 55s vs 62s (0.9×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 11/7/14 | 61% | 16%–100% | 4 | 0 vs 0 | 422k vs 631k (0.7×) | 167s vs 238s (0.7×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 16/6/10 | 73% | 0%–100% | 4 | 0 vs 0 | 437k vs 546k (0.8×) | 102s vs 105s (1.0×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 15/11/6 | 58% | 16%–100% | 4 | 0 vs 0 | 521k vs 702k (0.7×) | 179s vs 174s (1.0×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 21/8/3 | 72% | 33%–100% | 4 | 0 vs 0 | 117k vs 120k (1.0×) | 34s vs 33s (1.0×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 14/0/18 | 100% | 100%–100% | 4 | 0 vs 0 | 253k vs 411k (0.6×) | 78s vs 91s (0.9×) | **better** |
| code-review | full vs pack:pstack@poteto-mode | 21/4/7 | 84% | 48%–100% | 4 | 0 vs 0 | 142k vs 162k (0.9×) | 53s vs 51s (1.0×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 151/51/86 | 75% | 58%–89% | 4 | 1 vs 0 | 264k vs 437k (0.6×) | 80s vs 92s (0.9×) | **inconclusive** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion inconclusive, tdd inconclusive, workflow inconclusive, babysit-pr inconclusive, probe inconclusive, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 51% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 81% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 70% (≥ 25% of pairs decided)
