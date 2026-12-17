# Skill bench dev7-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 3/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 206k vs 217k (1.0×) | 42s vs 53s (0.8×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 393k vs 391k (1.0×) | 166s vs 115s (1.4×) | **signal only (2 runs per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 307k vs 453k (0.7×) | 142s vs 148s (1.0×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 0 | 335k vs 472k (0.7×) | 172s vs 191s (0.9×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 113k vs 117k (1.0×) | 30s vs 38s (0.8×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/2 | – | ––– | 2 | 0 vs 0 | 293k vs 359k (0.8×) | 75s vs 86s (0.9×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 195k vs 294k (0.7×) | 90s vs 147s (0.6×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 1 | 180k vs 343k (0.5×) | 52s vs 99s (0.5×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 11/1/6 | 92% | 60%–100% | 2 | 0 vs 1 | 225k vs 283k (0.8×) | 75s vs 90s (0.8×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb signal only (2 runs per arm), babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe signal only (2 runs per arm), workflow signal only (2 runs per arm), refactor-companion signal only (2 runs per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- ok pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 45% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 67% (≥ 25% of pairs decided)
