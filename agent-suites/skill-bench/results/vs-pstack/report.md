# Skill bench vs-pstack

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 4.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 16/6/10 | 73% | 0%–100% | 4 | 0 vs 0 | 96k vs 352k (0.3×) | 36s vs 63s (0.6×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 12/1/3 | 92% | 57%–100% | 4 | 0 vs 0 | 166k vs 647k (0.3×) | 67s vs 139s (0.5×) | **better** |
| babysit-pr | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 218k vs 575k (0.4×) | 73s vs 128s (0.6×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 32/7/13 | 82% | 36%–100% | 2 | 0 vs 0 | 108k vs 465k (0.2×) | 43s vs 85s (0.5×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, babysit-pr signal only (2 runs per arm), tdd missing, probe missing, workflow missing, refactor-companion missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 45% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 91% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 75% (≥ 25% of pairs decided)
