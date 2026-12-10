# Skill bench dev6-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 3.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 3/1/0 | 75% | 0%–100% | 2 | 0 vs 0 | 166k vs 244k (0.7×) | 33s vs 49s (0.7×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/1/0 | 0% | 0%–0% | 1 | 0 vs 0 | 560k vs 354k (1.6×) | 125s vs 92s (1.4×) | **signal only (1 run per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 1 | 299k vs 365k (0.8×) | 126s vs 87s (1.4×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 1/0/0 | 100% | 100%–100% | 1 | 0 vs 1 | 256k vs 36k (7.2×) | 118s vs 11s (10.4×) | **signal only (1 run per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/1/1 | 0% | 0%–0% | 2 | 0 vs 0 | 112k vs 146k (0.8×) | 35s vs 40s (0.9×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 1 | 365k vs 384k (1.0×) | 72s vs 67s (1.1×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/1/0 | 0% | 0%–0% | 1 | 1 vs 0 | 227k vs 474k (0.5×) | 102s vs 199s (0.5×) | **signal only (1 run per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 79k vs 475k (0.2×) | 19s vs 401s (0.0×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 7/5/3 | 58% | 14%–92% | 1 | 1 vs 3 | 196k vs 244k (0.8×) | 70s vs 49s (1.4×) | **signal only (1 run per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (1 run per arm), babysit-pr signal only (2 runs per arm), tdd signal only (1 run per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion signal only (1 run per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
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
- ok decisive rate: 80% (≥ 25% of pairs decided)
