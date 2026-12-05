# Skill bench dev6-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 10.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 0/1/2 | 0% | 0%–0% | 1 | 0 vs 0 | 124k vs 355k (0.3×) | 50s vs 68s (0.7×) | **signal only (1 run per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| tdd | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 373k vs 1017k (0.4×) | 138s vs 175s (0.8×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 105k vs 215k (0.5×) | 38s vs 56s (0.7×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 279k vs 687k (0.4×) | 102s vs 139s (0.7×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| css-craft | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 116k vs 265k (0.4×) | 45s vs 53s (0.8×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 6/1/4 | 86% | 25%–100% | 0 | 0 vs 0 | 125k vs 397k (0.3×) | 50s vs 82s (0.6×) | **signal only (0 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (1 run per arm), hillclimb missing, babysit-pr missing, tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion missing, css-craft signal only (2 runs per arm), taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 57% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 64% (≥ 25% of pairs decided)
