# Skill bench dev7-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 1/2/1 | 33% | 0%–100% | 2 | 0 vs 0 | 129k vs 387k (0.3×) | 65s vs 88s (0.7×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 283k vs 1499k (0.2×) | 125s vs 248s (0.5×) | **signal only (2 runs per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/2/0 | 0% | 0%–0% | 2 | 0 vs 0 | 358k vs 902k (0.4×) | 107s vs 162s (0.7×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 319k vs 605k (0.5×) | 130s vs 123s (1.1×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 106k vs 249k (0.4×) | 39s vs 55s (0.7×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 318k vs 1056k (0.3×) | 118s vs 230s (0.5×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 162k vs 483k (0.3×) | 92s vs 102s (0.9×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 103k vs 254k (0.4×) | 47s vs 57s (0.8×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 11/4/3 | 73% | 33%–100% | 2 | 0 vs 0 | 162k vs 512k (0.3×) | 92s vs 102s (0.9×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (2 runs per arm), babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion signal only (2 runs per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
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
- ok test–retest agreement: 67% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 83% (≥ 25% of pairs decided)
