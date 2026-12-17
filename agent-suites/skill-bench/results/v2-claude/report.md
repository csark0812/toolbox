# Skill bench v2-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 4.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 11/11/10 | 50% | 13%–89% | 4 | 0 vs 0 | 233k vs 397k (0.6×) | 398s vs 420s (0.9×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 10/6/0 | 63% | 25%–100% | 4 | 0 vs 0 | 446k vs 522k (0.9×) | 139s vs 185s (0.8×) | **inconclusive** |
| refactor-companion | full vs pack:pstack@poteto-mode | 16/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 249k vs 322k (0.8×) | 65s vs 69s (0.9×) | **better** |
| tdd | full vs pack:pstack@poteto-mode | 8/6/2 | 57% | 0%–100% | 4 | 3 vs 2 | 583k vs 443k (1.3×) | 290s vs 221s (1.3×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 11/3/2 | 79% | 29%–100% | 4 | 0 vs 0 | 412k vs 475k (0.9×) | 86s vs 133s (0.6×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 8/5/3 | 62% | 0%–100% | 4 | 0 vs 0 | 558k vs 832k (0.7×) | 178s vs 173s (1.0×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 9/4/3 | 69% | 18%–100% | 4 | 0 vs 0 | 129k vs 166k (0.8×) | 30s vs 45s (0.7×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 3/6/7 | 33% | 0%–100% | 4 | 0 vs 0 | 215k vs 297k (0.7×) | 58s vs 75s (0.8×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 9/0/7 | 100% | 100%–100% | 4 | 0 vs 0 | 318k vs 243k (1.3×) | 69s vs 67s (1.0×) | **better** |
| all tasks | full vs pack:pstack@poteto-mode | 85/41/34 | 67% | 48%–85% | 4 | 3 vs 2 | 269k vs 384k (0.7×) | 86s vs 95s (0.9×) | **inconclusive** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb inconclusive, tdd inconclusive, workflow inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive)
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
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 79% (≥ 25% of pairs decided)
