# Skill bench dev9-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 167k vs 320k (0.5×) | 36s vs 54s (0.7×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/2/0 | 0% | 0%–0% | 2 | 0 vs 0 | 312k vs 589k (0.5×) | 126s vs 152s (0.8×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 0/1/1 | 0% | 0%–0% | 2 | 0 vs 0 | 400k vs 402k (1.0×) | 143s vs 167s (0.9×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| refactor-companion | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 223k vs 449k (0.5×) | 118s vs 185s (0.6×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 175k vs 423k (0.4×) | 55s vs 112s (0.5×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 6/3/1 | 67% | 14%–100% | 2 | 0 vs 0 | 224k vs 421k (0.5×) | 93s vs 143s (0.7×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging signal only (2 runs per arm), hillclimb missing, babysit-pr signal only (2 runs per arm), tdd signal only (2 runs per arm), probe missing, workflow missing, refactor-companion signal only (2 runs per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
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
- ok decisive rate: 90% (≥ 25% of pairs decided)
