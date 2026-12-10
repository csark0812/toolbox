# Skill bench dev5-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| hillclimb | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| tdd | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| probe | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| workflow | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| refactor-companion | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 165k vs 551k (0.3×) | 85s vs 139s (0.6×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 72k vs 277k (0.3×) | 40s vs 67s (0.6×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 4/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 112k vs 426k (0.3×) | 60s vs 99s (0.6×) | **signal only (2 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging missing, hillclimb missing, babysit-pr missing, tdd missing, probe missing, workflow missing, refactor-companion signal only (2 runs per arm), css-craft signal only (2 runs per arm), taste missing, code-review missing)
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
- ok test–retest agreement: n/a (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 100% (≥ 25% of pairs decided)
