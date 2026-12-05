# Skill bench v2-codex

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 14.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 5/1/26 | 83% | 0%–100% | 4 | 0 vs 0 | 149k vs 480k (0.3×) | 55s vs 86s (0.6×) | **saturated** |
| hillclimb | full vs pack:pstack@poteto-mode | 11/0/1 | 100% | 100%–100% | 3 | 0 vs 1 | 218k vs 634k (0.3×) | 98s vs 183s (0.5×) | **signal only (3 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/12/4 | 0% | 0%–0% | 4 | 0 vs 0 | 165k vs 435k (0.4×) | 72s vs 89s (0.8×) | **not-better** |
| tdd | full vs pack:pstack@poteto-mode | 10/0/6 | 100% | 100%–100% | 4 | 4 vs 4 | 444k vs 900k (0.5×) | 157s vs 144s (1.1×) | **better** |
| workflow | full vs pack:pstack@poteto-mode | 10/2/4 | 83% | 31%–100% | 4 | 0 vs 0 | 299k vs 1092k (0.3×) | 118s vs 175s (0.7×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 12/4/0 | 75% | 25%–100% | 4 | 4 vs 3 | 341k vs 228k (1.5×) | 82s vs 49s (1.7×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 7/2/7 | 78% | 0%–100% | 4 | 0 vs 0 | 115k vs 233k (0.5×) | 36s vs 57s (0.6×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 4/5/7 | 44% | 0%–100% | 4 | 0 vs 0 | 128k vs 287k (0.4×) | 52s vs 72s (0.7×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 59/26/55 | 69% | 40%–94% | 0 | 8 vs 8 | 168k vs 440k (0.4×) | 67s vs 87s (0.8×) | **signal only (0 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: hillclimb signal only (3 runs per arm), refactor-companion not-better, workflow inconclusive, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive, code-review missing)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 42% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 85% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 61% (≥ 25% of pairs decided)
