# Skill bench dev3-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 1.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 2/0/2 | 100% | 100%–100% | 2 | 0 vs 1 | 196k vs 285k (0.7×) | 40s vs 49s (0.8×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/1/0 | 0% | 0%–0% | 1 | 0 vs 0 | 186k vs 396k (0.5×) | 46s vs 96s (0.5×) | **signal only (1 run per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 213k vs 610k (0.3×) | 94s vs 146s (0.6×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 0 | 474k vs 461k (1.0×) | 138s vs 203s (0.7×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 132k vs 230k (0.6×) | 33s vs 50s (0.7×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 1 | 220k vs 160k (1.4×) | 66s vs 37s (1.8×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 6/2/5 | 75% | 25%–100% | 1 | 0 vs 2 | 198k vs 299k (0.7×) | 49s vs 60s (0.8×) | **signal only (1 run per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (1 run per arm), babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 48% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 62% (≥ 25% of pairs decided)
