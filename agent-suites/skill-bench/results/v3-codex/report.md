# Skill bench v3-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 26.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 11/3/18 | 79% | 13%–100% | 4 | 0 vs 0 | 129k vs 449k (0.3×) | 60s vs 106s (0.6×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 9/8/7 | 53% | 14%–90% | 3 | 0 vs 0 | 346k vs 907k (0.4×) | 177s vs 247s (0.7×) | **signal only (3 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 7/2/19 | 78% | 0%–100% | 3 | 3 vs 4 | 209k vs 622k (0.3×) | 108s vs 140s (0.8×) | **signal only (3 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 10/12/10 | 45% | 8%–87% | 4 | 2 vs 2 | 465k vs 638k (0.7×) | 182s vs 143s (1.3×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 28/0/4 | 100% | 100%–100% | 4 | 0 vs 0 | 383k vs 1335k (0.3×) | 142s vs 247s (0.6×) | **better** |
| babysit-pr | full vs pack:pstack@poteto-mode | 16/14/2 | 53% | 0%–100% | 4 | 8 vs 6 | 394k vs 606k (0.6×) | 119s vs 131s (0.9×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 5/6/21 | 45% | 0%–100% | 4 | 0 vs 0 | 98k vs 230k (0.4×) | 31s vs 58s (0.5×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 18/4/10 | 82% | 0%–100% | 4 | 1 vs 3 | 123k vs 363k (0.3×) | 59s vs 69s (0.9×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 1/15/12 | 6% | 0%–50% | 3 | 0 vs 0 | 390k vs 372k (1.0×) | 134s vs 114s (1.2×) | **signal only (3 runs per arm)** |
| all tasks | full vs pack:pstack@poteto-mode | 105/64/103 | 62% | 41%–81% | 3 | 14 vs 15 | 305k vs 442k (0.7×) | 119s vs 122s (1.0×) | **signal only (3 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb signal only (3 runs per arm), refactor-companion signal only (3 runs per arm), tdd inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive, code-review signal only (3 runs per arm))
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
- ok test–retest agreement: 93% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 62% (≥ 25% of pairs decided)
