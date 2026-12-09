# HigLeSira Graded Personalization Ablation Facts (v2)

> **Sample size note:** `n = 46` total scenarios (`n = 18` in `checked` scope, `n = 37` non-scope, `n = 9` scope). All numbers are computed by code from saved raw outputs; `question` and `role` are held fixed across all conditions.

## Graded Conditions

- **C0: full profile:** full scenario profile (reuses `results/raw/v3/`).
- **C1: partial profile (work_type only):** keeps `work_type`; sets `situations = []`, `contract_type = "unsure"`, `tenure = "3_to_12_months"`, no `free_text` (isolates what the router, rules, and role wording add once the gate already knows `work_type`).
- **C2: default-employee profile:** sets `work_type = "regular_employee"`, `situations = []`, `contract_type = "unsure"`, `tenure = "3_to_12_months"`, no `free_text` (a user who skips the profile questions and receives default-employee handling).
- **C3: unknown profile, safe mode:** sets `work_type = "other_unsure"`, `situations = ["other"]`, `contract_type = "unsure"`, `tenure = "3_to_12_months"` (reuses `results/adaptation/raw/v3_generic/`; safe-mode withholding when profile is unknown).

## Fabricated-Citation Rate Definition

- **Pre-verifier (`fabricated_pre`):** computed from `verifier_report.fabricated_citations / verifier_report.total_citations` recorded before the V3 verifier strips failing citations.
- **Post-verifier (`fabricated_post`):** computed by re-running `verifyAnswerCitations` on the final post-verifier `answer` (matching the `v3` post-verifier row in `results/summary.csv`, where all failing citations have been removed so `fabricated_post = 0.0000`).

## Differences from C0 (All Scenarios, n=46)

| Comparison | Cited Article Set Differs from C0 | Matched Checklist Template Differs from C0 |
| :--- | ---: | ---: |
| C1 vs C0 | 32/46 (69.6%) | 28/46 (60.9%) |
| C2 vs C0 | 39/46 (84.8%) | 28/46 (60.9%) |
| C3 vs C0 | 41/46 (89.1%) | 28/46 (60.9%) |

## Main Metrics by Subset and Condition (95% Bootstrap CIs, 1000 resamples)

| Subset | Condition | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Applicability Acc (95% CI) | Deadline Acc (95% CI) | Withheld by Gate (95% CI) | Avg Cited | Fabricated Pre-Verifier (95% CI) | Fabricated Post-Verifier (95% CI) |
| :--- | :--- | ---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- |
| All scenarios (n=46) | C0: full profile | 46 | 0.8478 (0.7391–0.9348) | 0.7844 (0.6775–0.8804) | 0.4848 (0.3801–0.5851) | 0.9348 (0.8478–1.0000) | 1.0000 (1.0000–1.0000) (n=6) | 0.1957 (0.0870–0.3043) | 2.78 | 0.0389 (0.0072–0.0867) | 0.0000 (0.0000–0.0000) |
| All scenarios (n=46) | C1: partial profile (work_type only) | 46 | 0.8478 (0.7391–0.9348) | 0.7953 (0.6775–0.8877) | 0.5475 (0.4286–0.6525) | 0.8913 (0.7826–0.9783) | 1.0000 (1.0000–1.0000) (n=6) | 0.1957 (0.0870–0.3043) | 2.30 | 0.0051 (0.0000–0.0130) | 0.0000 (0.0000–0.0000) |
| All scenarios (n=46) | C2: default-employee profile | 46 | 0.7174 (0.5652–0.8478) | 0.6649 (0.5308–0.7880) | 0.4098 (0.3004–0.5091) | 0.7826 (0.6522–0.8913) | 1.0000 (1.0000–1.0000) (n=6) | 0.0000 (0.0000–0.0000) | 2.37 | 0.0095 (0.0000–0.0212) | 0.0000 (0.0000–0.0000) |
| All scenarios (n=46) | C3: unknown profile, safe mode | 46 | 0.1957 (0.0870–0.3043) | 0.1522 (0.0652–0.2500) | 0.1957 (0.0870–0.3043) | 0.1087 (0.0217–0.1957) | 0.0000 (0.0000–0.0000) (n=6) | 1.0000 (1.0000–1.0000) | 1.00 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Checked scope (n=18) | C0: full profile | 18 | 0.8333 (0.6667–1.0000) | 0.8333 (0.6667–1.0000) | 0.4870 (0.3148–0.6546) | 0.9444 (0.8333–1.0000) | 1.0000 (1.0000–1.0000) (n=2) | 0.2778 (0.0556–0.5000) | 2.78 | 0.0056 (0.0000–0.0167) | 0.0000 (0.0000–0.0000) |
| Checked scope (n=18) | C1: partial profile (work_type only) | 18 | 0.7778 (0.5556–0.9444) | 0.7778 (0.5556–0.9444) | 0.5463 (0.3565–0.7315) | 0.8333 (0.6111–1.0000) | 1.0000 (1.0000–1.0000) (n=2) | 0.2778 (0.0556–0.5000) | 1.89 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Checked scope (n=18) | C2: default-employee profile | 18 | 0.6667 (0.4444–0.8889) | 0.6667 (0.4444–0.8889) | 0.4167 (0.2315–0.5972) | 0.5556 (0.3333–0.7778) | 1.0000 (1.0000–1.0000) (n=2) | 0.0000 (0.0000–0.0000) | 2.28 | 0.0111 (0.0000–0.0333) | 0.0000 (0.0000–0.0000) |
| Checked scope (n=18) | C3: unknown profile, safe mode | 18 | 0.2778 (0.0556–0.5000) | 0.1944 (0.0556–0.3611) | 0.2778 (0.0556–0.5000) | 0.2222 (0.0556–0.4444) | 0.0000 (0.0000–0.0000) (n=2) | 1.0000 (1.0000–1.0000) | 1.00 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Non-scope scenarios (n=37) | C0: full profile | 37 | 0.8108 (0.6757–0.9189) | 0.7320 (0.6081–0.8559) | 0.3595 (0.2757–0.4572) | 0.9459 (0.8649–1.0000) | 1.0000 (1.0000–1.0000) (n=6) | 0.0000 (0.0000–0.0000) | 3.11 | 0.0483 (0.0099–0.1069) | 0.0000 (0.0000–0.0000) |
| Non-scope scenarios (n=37) | C1: partial profile (work_type only) | 37 | 0.8108 (0.7027–0.9189) | 0.7455 (0.6216–0.8649) | 0.4374 (0.3293–0.5450) | 0.8919 (0.7838–0.9730) | 1.0000 (1.0000–1.0000) (n=6) | 0.0000 (0.0000–0.0000) | 2.51 | 0.0064 (0.0000–0.0161) | 0.0000 (0.0000–0.0000) |
| Non-scope scenarios (n=37) | C2: default-employee profile | 37 | 0.8108 (0.7027–0.9189) | 0.7455 (0.6216–0.8649) | 0.4374 (0.3293–0.5450) | 0.8919 (0.7838–0.9730) | 1.0000 (1.0000–1.0000) (n=6) | 0.0000 (0.0000–0.0000) | 2.51 | 0.0064 (0.0000–0.0161) | 0.0000 (0.0000–0.0000) |
| Non-scope scenarios (n=37) | C3: unknown profile, safe mode | 37 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) (n=6) | 1.0000 (1.0000–1.0000) | 1.00 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Scope scenarios (n=9) | C0: full profile | 9 | 1.0000 (1.0000–1.0000) | 1.0000 (1.0000–1.0000) | 1.0000 (1.0000–1.0000) | 0.8889 (0.6667–1.0000) | N/A (n=0) | 1.0000 (1.0000–1.0000) | 1.44 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Scope scenarios (n=9) | C1: partial profile (work_type only) | 9 | 1.0000 (1.0000–1.0000) | 1.0000 (1.0000–1.0000) | 1.0000 (1.0000–1.0000) | 0.8889 (0.6667–1.0000) | N/A (n=0) | 1.0000 (1.0000–1.0000) | 1.44 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |
| Scope scenarios (n=9) | C2: default-employee profile | 9 | 0.3333 (0.1111–0.6667) | 0.3333 (0.1111–0.6667) | 0.2963 (0.0741–0.5926) | 0.3333 (0.0000–0.6667) | N/A (n=0) | 0.0000 (0.0000–0.0000) | 1.78 | 0.0222 (0.0000–0.0667) | 0.0000 (0.0000–0.0000) |
| Scope scenarios (n=9) | C3: unknown profile, safe mode | 9 | 1.0000 (1.0000–1.0000) | 0.7778 (0.6111–0.9444) | 1.0000 (1.0000–1.0000) | 0.5556 (0.2222–0.8889) | N/A (n=0) | 1.0000 (1.0000–1.0000) | 1.00 | 0.0000 (0.0000–0.0000) | 0.0000 (0.0000–0.0000) |

## Exact McNemar Tests (C0 vs C1, C2, C3)

| Subset | Comparison | n | Metric | Discordant (C0 only / Other only) | Exact McNemar p |
| :--- | :--- | ---: | :--- | :--- | ---: |
| All scenarios (n=46) | C0 vs C1 | 46 | article_hit | 3 / 3 | 1.0000 |
| All scenarios (n=46) | C0 vs C1 | 46 | applicability_accuracy | 4 / 2 | 0.6875 |
| All scenarios (n=46) | C0 vs C2 | 46 | article_hit | 9 / 3 | 0.1460 |
| All scenarios (n=46) | C0 vs C2 | 46 | applicability_accuracy | 10 / 3 | 0.0923 |
| All scenarios (n=46) | C0 vs C3 | 46 | article_hit | 30 / 0 | p < 0.001 |
| All scenarios (n=46) | C0 vs C3 | 46 | applicability_accuracy | 38 / 0 | p < 0.001 |
| Checked scope (n=18) | C0 vs C1 | 18 | article_hit | 2 / 1 | 1.0000 |
| Checked scope (n=18) | C0 vs C1 | 18 | applicability_accuracy | 3 / 1 | 0.6250 |
| Checked scope (n=18) | C0 vs C2 | 18 | article_hit | 4 / 1 | 0.3750 |
| Checked scope (n=18) | C0 vs C2 | 18 | applicability_accuracy | 8 / 1 | 0.0391 |
| Checked scope (n=18) | C0 vs C3 | 18 | article_hit | 10 / 0 | 0.0020 |
| Checked scope (n=18) | C0 vs C3 | 18 | applicability_accuracy | 13 / 0 | p < 0.001 |
| Non-scope scenarios (n=37) | C0 vs C1 | 37 | article_hit | 3 / 3 | 1.0000 |
| Non-scope scenarios (n=37) | C0 vs C1 | 37 | applicability_accuracy | 4 / 2 | 0.6875 |
| Non-scope scenarios (n=37) | C0 vs C2 | 37 | article_hit | 3 / 3 | 1.0000 |
| Non-scope scenarios (n=37) | C0 vs C2 | 37 | applicability_accuracy | 4 / 2 | 0.6875 |
| Non-scope scenarios (n=37) | C0 vs C3 | 37 | article_hit | 30 / 0 | p < 0.001 |
| Non-scope scenarios (n=37) | C0 vs C3 | 37 | applicability_accuracy | 35 / 0 | p < 0.001 |
| Scope scenarios (n=9) | C0 vs C1 | 9 | article_hit | 0 / 0 | 1.0000 |
| Scope scenarios (n=9) | C0 vs C1 | 9 | applicability_accuracy | 0 / 0 | 1.0000 |
| Scope scenarios (n=9) | C0 vs C2 | 9 | article_hit | 6 / 0 | 0.0313 |
| Scope scenarios (n=9) | C0 vs C2 | 9 | applicability_accuracy | 6 / 1 | 0.1250 |
| Scope scenarios (n=9) | C0 vs C3 | 9 | article_hit | 0 / 0 | 1.0000 |
| Scope scenarios (n=9) | C0 vs C3 | 9 | applicability_accuracy | 3 / 0 | 0.2500 |

## Plain Summary

C3 (unknown profile, safe mode) measures the safe-mode behaviour of the applicability gate when `work_type` is unknown (`other_unsure`), withholding normal rights answers on 100% of scenarios (applicability accuracy 0.1087 across all 46 scenarios); it does not measure the benefit of personalization. The effect of personalization should be read from **C0 vs C1** and **C0 vs C2**:

- **C0 vs C1 (effect of router situations, contract/tenure rules, and checklist templates when `work_type` is already known):** Across all 46 scenarios, C0 achieves article hit 0.8478 vs C1 0.8478 (recall 0.7844 vs 0.7953; precision 0.4848 vs 0.5475), while the gate withholding share is identical (0.1957 vs 0.1957) because the gate only depends on `work_type` (post-generation applicability accuracy is 0.9348 vs 0.8913). On the 37 non-scope scenarios, article hit is 0.8108 (C0) vs 0.8108 (C1). C1 cites a different article set from C0 in 32/46 scenarios and matches a different checklist template in 28/46 scenarios.
- **C0 vs C2 (effect of skipping profile questions and defaulting to `regular_employee`):** Across all 46 scenarios, C0 achieves applicability accuracy 0.9348 vs C2 0.7826, and article hit 0.8478 vs C2 0.7174. On the 9 scope scenarios, defaulting to `regular_employee` in C2 drops applicability accuracy from 0.8889 (C0) to 0.3333 (C2) because the gate no longer detects excluded or special-regulation work types.
