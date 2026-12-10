# Skill bench r1-fix-a

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| tdd | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 4 | 0 vs 0 | 487k vs 500k (1.0×) | 207s vs 217s (1.0×) | **better** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| refactor-companion | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 4 | 0 vs 1 | 269k vs 425k (0.6×) | 106s vs 144s (0.7×) | **better** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 8/0/0 | 100% | 100%–100% | 4 | 0 vs 1 | 390k vs 437k (0.9×) | 151s vs 157s (1.0×) | **better** |

## Required bar for full: not met

- ok pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging missing, hillclimb missing, babysit-pr missing, probe missing, workflow missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- ok pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 50% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 100% (≥ 25% of pairs decided)
