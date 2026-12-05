# Skill bench holdout-claude

Judge v1 (codex). A verdict needs 4+ runs per arm per task and a healthy judge. Infrastructure exclusions: 11.

| Skill | Arm vs baseline | W/L/T | Win rate | 95% CI | Runs | Check failures | Median tokens | Median time | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| evidence-based-debugging | full@workflow vs pack:pstack@poteto-mode | 9/4/3 | 69% | 20%–100% | 4 | 0 vs 0 | 181k vs 295k (0.6×) | 55s vs 65s (0.9×) | **inconclusive** |
| hillclimb | full@workflow vs pack:pstack@poteto-mode | 15/0/1 | 100% | 100%–100% | 4 | 0 vs 0 | 523k vs 466k (1.1×) | 119s vs 109s (1.1×) | **better** |
| babysit-pr | full@workflow vs pack:pstack@poteto-mode | 3/9/4 | 25% | 0%–80% | 4 | 0 vs 0 | 524k vs 671k (0.8×) | 137s vs 150s (0.9×) | **inconclusive** |
| tdd | full@workflow vs pack:pstack@poteto-mode | 1/8/3 | 11% | 0%–67% | 3 | 0 vs 0 | 982k vs 955k (1.0×) | 264s vs 274s (1.0×) | **signal only (3 runs per arm)** |
| refactor-companion | full@workflow vs pack:pstack@poteto-mode | 8/0/8 | 100% | 100%–100% | 4 | 0 vs 2 | 424k vs 130k (3.3×) | 154s vs 35s (4.4×) | **better** |
| probe | full@workflow vs pack:pstack@poteto-mode | 11/1/4 | 92% | 57%–100% | 4 | 0 vs 0 | 138k vs 165k (0.8×) | 37s vs 54s (0.7×) | **better** |
| workflow | full@workflow vs pack:pstack@poteto-mode | 2/9/5 | 18% | 0%–80% | 4 | 0 vs 0 | 342k vs 515k (0.7×) | 75s vs 93s (0.8×) | **inconclusive** |
| css-craft | full@workflow vs pack:pstack@poteto-mode | 12/0/4 | 100% | 100%–100% | 4 | 0 vs 1 | 161k vs 214k (0.8×) | 33s vs 52s (0.6×) | **better** |
| all tasks | full@workflow vs pack:pstack@poteto-mode | 61/31/32 | 66% | 35%–92% | 3 | 0 vs 3 | 417k vs 378k (1.1×) | 112s vs 84s (1.3×) | **signal only (3 runs per arm)** |
| evidence-based-debugging | full vs pack:pstack@poteto-mode | 3/8/5 | 27% | 0%–80% | 4 | 0 vs 0 | 140k vs 295k (0.5×) | 37s vs 65s (0.6×) | **inconclusive** |
| hillclimb | full vs pack:pstack@poteto-mode | 12/3/1 | 80% | 31%–100% | 4 | 0 vs 0 | 381k vs 466k (0.8×) | 103s vs 109s (1.0×) | **inconclusive** |
| babysit-pr | full vs pack:pstack@poteto-mode | 0/15/1 | 0% | 0%–0% | 4 | 0 vs 0 | 378k vs 671k (0.6×) | 140s vs 150s (0.9×) | **not-better** |
| tdd | full vs pack:pstack@poteto-mode | 4/7/1 | 36% | 0%–100% | 3 | 0 vs 0 | 308k vs 955k (0.3×) | 232s vs 274s (0.8×) | **signal only (3 runs per arm)** |
| refactor-companion | full vs pack:pstack@poteto-mode | 11/4/1 | 73% | 25%–100% | 4 | 0 vs 2 | 156k vs 130k (1.2×) | 43s vs 35s (1.2×) | **inconclusive** |
| probe | full vs pack:pstack@poteto-mode | 8/2/6 | 80% | 0%–100% | 4 | 0 vs 0 | 82k vs 165k (0.5×) | 30s vs 54s (0.5×) | **inconclusive** |
| workflow | full vs pack:pstack@poteto-mode | 6/9/1 | 40% | 0%–100% | 4 | 0 vs 0 | 164k vs 515k (0.3×) | 48s vs 93s (0.5×) | **inconclusive** |
| css-craft | full vs pack:pstack@poteto-mode | 8/4/4 | 67% | 0%–100% | 4 | 0 vs 1 | 103k vs 214k (0.5×) | 20s vs 52s (0.4×) | **inconclusive** |
| all tasks | full vs pack:pstack@poteto-mode | 52/52/20 | 50% | 25%–75% | 3 | 0 vs 3 | 163k vs 378k (0.4×) | 48s vs 84s (0.6×) | **signal only (3 runs per arm)** |

## Required bar for full@workflow: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, babysit-pr inconclusive, tdd signal only (3 runs per arm), workflow inconclusive)
- ok judge healthy

## Strong claim for full@workflow: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- FAIL median token ratio ≤ 0.8
- ok judge healthy

## Required bar for full: not met

- FAIL pooled verdict better
- FAIL every skill better or saturated (short: evidence-based-debugging inconclusive, hillclimb inconclusive, babysit-pr not-better, tdd signal only (3 runs per arm), refactor-companion inconclusive, probe inconclusive, workflow inconclusive, css-craft inconclusive)
- ok judge healthy

## Strong claim for full: not met

- FAIL pooled win rate ≥ 90%
- FAIL pooled lower bound ≥ 60%
- FAIL every skill better
- ok median token ratio ≤ 0.8
- ok judge healthy

## Judge health: healthy

- ok position bias: 52% (first-shown wins 40–60% of decisive calls)
- ok identical-pair noise: 0% (≤ 20% non-tie on identical pairs)
- ok known-gap accuracy: 100% (≥ 80% (4/5) intact side wins)
- ok test–retest agreement: 90% (≥ 70% same result on re-judge (from 5 re-tests))
- ok decisive rate: 76% (≥ 25% of pairs decided)
