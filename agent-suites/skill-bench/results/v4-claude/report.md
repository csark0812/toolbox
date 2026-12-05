# Skill bench v4-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 9.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 27/13/8 | 68% | 28%–98% | 4 | 0 vs 0 | 200k vs 294k (0.7×) | 47s vs 71s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 34/2/12 | 94% | 73%–100% | 4 | 0 vs 0 | 642k vs 564k (1.1×) | 393s vs 194s (2.0×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 25/11/12 | 69% | 30%–100% | 4 | 0 vs 0 | 267k vs 421k (0.6×) | 97s vs 111s (0.9×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 29/9/10 | 76% | 41%–100% | 4 | 1 vs 0 | 516k vs 525k (1.0×) | 255s vs 259s (1.0×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 8/25/15 | 24% | 0%–57% | 4 | 3 vs 0 | 366k vs 322k (1.1×) | 90s vs 81s (1.1×) | **not-better** |
| babysit-pr | full vs pack:pstack@poteto-mode | 25/11/12 | 69% | 23%–100% | 4 | 0 vs 0 | 520k vs 698k (0.7×) | 193s vs 204s (0.9×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 27/11/10 | 71% | 25%–100% | 4 | 0 vs 0 | 116k vs 118k (1.0×) | 33s vs 34s (1.0×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 6/15/27 | 29% | 0%–100% | 4 | 3 vs 4 | 289k vs 505k (0.6×) | 69s vs 119s (0.6×) | **inconclusive** |
| code-review | full vs pack:pstack@poteto-mode | 23/13/12 | 64% | 15%–100% | 4 | 0 vs 0 | 123k vs 141k (0.9×) | 45s vs 49s (0.9×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 204/110/118 | 65% | 50%–79% | 4 | 7 vs 4 | 291k vs 397k (0.7×) | 79s vs 99s (0.8×) | **inconclusive** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion inconclusive, tdd inconclusive, workflow not-better, babysit-pr inconclusive, probe inconclusive, css-craft inconclusive, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 54% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 80% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 73% (≥ 25% of pairs decided)
