# Skill bench dev3-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 2.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 2/1/1 | 67% | 0%–100% | 2 | 0 vs 0 | 141k vs 402k (0.4×) | 47s vs 69s (0.7×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/1/0 | 0% | 0%–0% | 1 | 0 vs 0 | 243k vs 907k (0.3×) | 92s vs 166s (0.6×) | **signal only (1 run per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/0/1 | – | ––– | 1 | 0 vs 0 | 273k vs 807k (0.3×) | 74s vs 114s (0.7×) | **signal only (1 run per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 235k vs 699k (0.3×) | 84s vs 106s (0.8×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 96k vs 267k (0.4×) | 31s vs 54s (0.6×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 0/2/0 | 0% | 0%–0% | 2 | 2 vs 0 | 172k vs 805k (0.2×) | 59s vs 135s (0.4×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 3/4/5 | 43% | 0%–100% | 1 | 2 vs 0 | 176k vs 539k (0.3×) | 60s vs 84s (0.7×) | **signal only (1 run per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (1 run per arm), babysit-pr signal only (1 run per arm), tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion missing, css-craft missing, taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 54% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 58% (≥ 25% of pairs decided)
