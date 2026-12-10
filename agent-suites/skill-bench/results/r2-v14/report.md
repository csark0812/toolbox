# Skill bench r2-v14

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 8/1/3 | 89% | 38%–100% | 4 | 12 vs 12 | 273k vs 340k (0.8×) | 57s vs 57s (1.0×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 7/1/4 | 88% | 33%–100% | 4 | 1 vs 0 | 481k vs 963k (0.5×) | 201s vs 185s (1.1×) | **inconclusive** |
| refactor-companion | full vs pack:pstack@poteto-mode | 8/1/3 | 89% | 42%–100% | 4 | 4 vs 4 | 291k vs 334k (0.9×) | 79s vs 64s (1.2×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 1/3/8 | 25% | 0%–100% | 4 | 7 vs 7 | 595k vs 896k (0.7×) | 110s vs 146s (0.8×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 9/2/1 | 82% | 33%–100% | 4 | 0 vs 0 | 237k vs 173k (1.4×) | 41s vs 35s (1.2×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 6/2/4 | 75% | 13%–100% | 4 | 5 vs 2 | 397k vs 389k (1.0×) | 110s vs 268s (0.4×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 7/5/0 | 58% | 11%–100% | 4 | 3 vs 0 | 808k vs 1020k (0.8×) | 169s vs 184s (0.9×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 0/5/7 | 0% | 0%–0% | 4 | 4 vs 2 | 255k vs 444k (0.6×) | 75s vs 116s (0.6×) | **not-better** |
| code-review | full vs pack:pstack@poteto-mode | 8/1/3 | 89% | 43%–100% | 4 | 0 vs 0 | 181k vs 206k (0.9×) | 38s vs 42s (0.9×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 54/21/33 | 72% | 53%–89% | 4 | 36 vs 27 | 346k vs 407k (0.9×) | 85s vs 102s (0.8×) | **inconclusive** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb inconclusive, refactor-companion inconclusive, workflow inconclusive, probe inconclusive, tdd inconclusive, babysit-pr inconclusive, css-craft not-better, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 50% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 92% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 69% (≥ 25% of pairs decided)
