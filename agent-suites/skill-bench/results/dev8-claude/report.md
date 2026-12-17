# Skill bench dev8-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 0.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 3/0/1 | 100% | 100%–100% | 2 | 0 vs 0 | 219k vs 285k (0.8×) | 47s vs 62s (0.8×) | **signal only (2 runs per arm)** |
| hillclimb | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 563k vs 316k (1.8×) | 184s vs 91s (2.0×) | **signal only (2 runs per arm)** |
| babysit-pr | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 362k vs 479k (0.8×) | 147s vs 104s (1.4×) | **signal only (2 runs per arm)** |
| tdd | full vs pack:pstack@poteto-mode | 0/1/1 | 0% | 0%–0% | 2 | 0 vs 0 | 333k vs 367k (0.9×) | 128s vs 195s (0.7×) | **signal only (2 runs per arm)** |
| probe | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 112k vs 117k (1.0×) | 30s vs 36s (0.8×) | **signal only (2 runs per arm)** |
| workflow | full vs pack:pstack@poteto-mode | 2/0/0 | 100% | 100%–100% | 2 | 0 vs 0 | 261k vs 382k (0.7×) | 67s vs 107s (0.6×) | **signal only (2 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 0 | 247k vs 423k (0.6×) | 116s vs 209s (0.6×) | **signal only (2 runs per arm)** |
| css-craft | full vs pack:pstack@poteto-mode | 1/1/0 | 50% | 0%–100% | 2 | 0 vs 0 | 152k vs 620k (0.2×) | 34s vs 134s (0.3×) | **signal only (2 runs per arm)** |
| taste | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| code-review | full vs pack:pstack@poteto-mode | 0/0/0 | – | ––– | 0 | 0 vs 0 | – | – | **missing** |
| all tasks | full vs pack:pstack@poteto-mode | 13/3/2 | 81% | 50%–100% | 2 | 0 vs 0 | 252k vs 349k (0.7×) | 67s vs 104s (0.6×) | **signal only (2 runs per arm)** |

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

- ok position bias: 56% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 100% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 89% (≥ 25% of pairs decided)
