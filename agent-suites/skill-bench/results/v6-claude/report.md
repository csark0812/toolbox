# Skill bench v6-claude

Judge v1 (claude-opus-5-5). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 8.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 32/9/7 | 78% | 33%–100% | 4 | 0 vs 0 | 226k vs 353k (0.6×) | 52s vs 76s (0.7×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 41/4/3 | 91% | 65%–100% | 4 | 0 vs 0 | 1092k vs 813k (1.3×) | 310s vs 586s (0.5×) | **better** |
| refactor-companion | full vs pack:pstack@poteto-mode | 22/12/14 | 65% | 18%–100% | 4 | 2 vs 0 | 276k vs 364k (0.8×) | 181s vs 131s (1.4×) | **inconclusive** |
| tdd | full vs pack:pstack@poteto-mode | 28/5/15 | 85% | 45%–100% | 4 | 4 vs 4 | 550k vs 869k (0.6×) | 310s vs 345s (0.9×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 36/1/11 | 97% | 85%–100% | 4 | 0 vs 4 | 433k vs 508k (0.9×) | 104s vs 132s (0.8×) | **better** |
| babysit-pr | full vs pack:pstack@poteto-mode | 23/12/13 | 66% | 34%–95% | 4 | 0 vs 0 | 522k vs 693k (0.8×) | 194s vs 203s (1.0×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 38/7/3 | 84% | 57%–100% | 4 | 0 vs 0 | 117k vs 153k (0.8×) | 33s vs 39s (0.8×) | **better** |
| css-craft | full vs pack:pstack@poteto-mode | 29/5/14 | 85% | 55%–100% | 4 | 0 vs 1 | 264k vs 404k (0.7×) | 87s vs 101s (0.9×) | **better** |
| code-review | full vs pack:pstack@poteto-mode | 25/9/14 | 74% | 18%–100% | 4 | 0 vs 0 | 129k vs 189k (0.7×) | 44s vs 45s (1.0×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 274/64/94 | 81% | 69%–91% | 4 | 6 vs 9 | 314k vs 448k (0.7×) | 100s vs 125s (0.8×) | **better** |

## Required bar for full: not met

- ok pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, refactor-companion inconclusive, tdd inconclusive, babysit-pr inconclusive, code-review inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- ok pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 51% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 89% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 78% (≥ 25% of pairs decided)
