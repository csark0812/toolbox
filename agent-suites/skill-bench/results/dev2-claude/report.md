# Skill bench dev2-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 2.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 1 | 272k vs 399k (0.7×) | 109s vs 80s (1.4×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| probe | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 106k vs 174k (0.6×) | 35s vs 41s (0.9×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 236k vs 398k (0.6×) | 66s vs 93s (0.7×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 3/1/2 | 75% | 0%–100% | 1 | 1 vs 2 | 235k vs 244k (1.0×) | 74s vs 58s (1.3×) | **signal only (1 run per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging missing, hillclimb missing, babysit-pr signal only (2 runs per arm), tdd missing, probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 50% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: n/a (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 67% (≥ 25% of pairs decided)
