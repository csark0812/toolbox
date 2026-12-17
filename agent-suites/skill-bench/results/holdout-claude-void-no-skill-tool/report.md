# Skill bench holdout-claude-void-no-skill-tool

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 15.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 0/15/1 | 0% | 0%–0% | 4 | 0 vs 0 | 235k vs 543k (0.4×) | 31s vs 72s (0.4×) | **withheld** |
| hillclimb | full vs pack:pstack@poteto-mode | 14/1/1 | 93% | 63%–100% | 4 | 0 vs 0 | 647k vs 495k (1.3×) | 109s vs 84s (1.3×) | **withheld** |
| babysit-pr | full vs pack:pstack@poteto-mode | 12/4/0 | 75% | 25%–100% | 4 | 0 vs 2 | 663k vs 807k (0.8×) | 139s vs 125s (1.1×) | **withheld** |
| tdd | full vs pack:pstack@poteto-mode | 2/7/3 | 22% | 0%–75% | 3 | 0 vs 0 | 615k vs 1134k (0.5×) | 226s vs 204s (1.1×) | **signal only (3 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 0/15/1 | 0% | 0%–0% | 4 | 0 vs 0 | 198k vs 533k (0.4×) | 35s vs 67s (0.5×) | **withheld** |
| probe | full vs pack:pstack@poteto-mode | 9/4/3 | 69% | 19%–100% | 4 | 0 vs 0 | 154k vs 307k (0.5×) | 25s vs 48s (0.5×) | **withheld** |
| workflow | full vs pack:pstack@poteto-mode | 3/7/6 | 30% | 0%–100% | 4 | 0 vs 0 | 279k vs 693k (0.4×) | 44s vs 86s (0.5×) | **withheld** |
| css-craft | full vs pack:pstack@poteto-mode | 3/12/1 | 20% | 0%–69% | 4 | 0 vs 1 | 194k vs 660k (0.3×) | 20s vs 89s (0.2×) | **withheld** |
| all tasks | full vs pack:pstack@poteto-mode | 43/65/16 | 40% | 13%–69% | 3 | 0 vs 3 | 255k vs 577k (0.4×) | 38s vs 80s (0.5×) | **signal only (3 runs per arm)** |

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging withheld, hillclimb withheld, babysit-pr withheld, tdd signal only (3 runs per arm), refactor-companion withheld, probe withheld, workflow withheld, css-craft withheld)
- FAIL judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- FAIL judge healthy

## Judge health: unhealthy (verdicts withheld)

- ok position bias: 53% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- FAIL known-gap accuracy: 60% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 75% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 87% (≥ 25% of pairs decided)
