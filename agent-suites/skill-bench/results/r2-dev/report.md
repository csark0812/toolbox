# Skill bench r2-dev

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 2 | 276k vs 375k (0.7×) | 51s vs 66s (0.8×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 3/1/0 | 75% | 0%–100% | 2 | 0 vs 0 | 222k vs 430k (0.5×) | 95s vs 79s (1.2×) | **signal only (2 runs per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 2 | 378k vs 589k (0.6×) | 138s vs 130s (1.1×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 330k vs 322k (1.0×) | 96s vs 184s (0.5×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 606k vs 656k (0.9×) | 112s vs 113s (1.0×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 19/1/0 | 95% | 75%–100% | 2 | 0 vs 4 | 324k vs 471k (0.7×) | 96s vs 93s (1.0×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (2 runs per arm), babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe missing, workflow signal only (2 runs per arm), refactor-companion missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- ok pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 50% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 100% (≥ 25% of pairs decided)
