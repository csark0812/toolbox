# Skill bench dev11-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 224k vs 182k (1.2×) | 59s vs 40s (1.5×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 351k vs 578k (0.6×) | 156s vs 170s (0.9×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 0/2/0 | 0% | 0%–0% | 2 | 0 vs 0 | 512k vs 617k (0.8×) | 388s vs 213s (1.8×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 1/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 321k vs 346k (0.9×) | 112s vs 94s (1.2×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 242k vs 358k (0.7×) | 118s vs 148s (0.8×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 0 | 136k vs 454k (0.3×) | 63s vs 126s (0.5×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 8/3/1 | 73% | 29%–100% | 2 | 0 vs 0 | 278k vs 396k (0.7×) | 114s vs 126s (0.9×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb missing, babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe missing, workflow signal only (2 runs per arm), refactor-companion signal only (2 runs per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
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
- ok test–retest agreement: n/a (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 92% (≥ 25% of pairs decided)
