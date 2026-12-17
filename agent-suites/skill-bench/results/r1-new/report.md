# Skill bench r1-new

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 233k vs 209k (1.1×) | 36s vs 43s (0.8×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 2 | 390k vs 582k (0.7×) | 120s vs 136s (0.9×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 3/1/0 | 75% | 0%–100% | 2 | 0 vs 0 | 495k vs 532k (0.9×) | 224s vs 345s (0.6×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 190k vs 156k (1.2×) | 38s vs 34s (1.1×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 3/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 422k vs 532k (0.8×) | 77s vs 91s (0.9×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 2/2/0 | 50% | 0%–100% | 2 | 0 vs 0 | 221k vs 520k (0.4×) | 125s vs 133s (0.9×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 3/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 219k vs 219k (1.0×) | 56s vs 56s (1.0×) | **signal only (2 runs per arm)** |
| all tasks | full vs pack:pstack@poteto-mode | 23/3/2 | 88% | 65%–100% | 2 | 0 vs 2 | 306k vs 402k (0.8×) | 71s vs 80s (0.9×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb missing, babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion signal only (2 runs per arm), css-craft missing, taste missing, code-review signal only (2 runs per arm))
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 52% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 93% (≥ 25% of pairs decided)
