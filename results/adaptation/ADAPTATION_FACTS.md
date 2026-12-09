# HigLeSira Adaptation & Personalization Facts

> **SUPERSEDED:** Part B in this file compared only full profile vs unknown (`other_unsure`) safe mode. See [ADAPTATION_FACTS_v2.md](file:///home/fitiha/Class/AWS-AdaptiveWebSystems-Dr.Girma/project/results/adaptation/ADAPTATION_FACTS_v2.md) for the graded personalization ablation (C0–C3).

> **Sample size note:** `n = 46` total scenarios (`n = 18` in the `checked` scope). All metrics are computed by code.

## Part A: Counterfactual Profile Sensitivity (No Generation Calls)

- **New embedding / classification calls:** 0
- **Expected gate change (`work_type` -> `managerial_employee` or `household_or_private_service`):** 74/74 (100.0%), exceptions: 0
- **Role wording instruction differences in `prompts/v3_full.txt`:**
  - `- If role is "worker", focus on the worker's rights, protections, and remedies.`
  - `- If role is "employer", focus on the employer's legal obligations, procedures, and compliance risks.`

| Attribute | Variants | Gate Changed | Chapters Changed | Top-5 Changed | Top-1 Changed | Rules Changed | Checklist Changed | Mean Top-5 Jaccard |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| role | 46 | 0.0000 | 0.0000 | 0.0000 | 0.0000 | 0.8043 | 0.6957 | 1.0000 |
| work_type | 185 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 0.8108 | 0.0000 |
| situations | 322 | 0.0000 | 0.6180 | 0.2857 | 0.0963 | 0.5311 | 0.4596 | 0.8622 |
| contract_type | 184 | 0.0000 | 0.0000 | 0.0000 | 0.0000 | 0.2174 | 0.0000 | 1.0000 |
| tenure | 138 | 0.0000 | 0.0000 | 0.0000 | 0.0000 | 0.7609 | 0.0000 | 1.0000 |

## Part B: Personalization Ablation (Personalized V3 vs Generic V3)

- **Generic profile definition:** keeps `question` and `role`; sets `work_type = "other_unsure"`, `contract_type = "unsure"`, `situations = ["other"]`, `tenure = "3_to_12_months"`, no `free_text`.
- **Scenarios where personalized V3 cites a different article set than generic V3:** 41/46 (89.1%)
- **Scenarios where matched checklist template differs:** 28/46 (60.9%)

### Main Metrics (All vs Checked Scope, 95% Bootstrap CIs)

| Scope | System | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Applicability (95% CI) | Deadline Acc | Fabricated (95% CI) | Avg Cited |
| :--- | :--- | ---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: |
| all | personalized_v3 | 46 | 0.8478 (0.7391–0.9348) | 0.7844 (0.6775–0.8804) | 0.4848 (0.3801–0.5851) | 0.9348 (0.8478–1.0000) | 1.0000 (n=6) | 0.0389 (0.0072–0.0867) | 2.78 |
| all | generic_v3 | 46 | 0.1957 (0.0870–0.3043) | 0.1522 (0.0652–0.2500) | 0.1957 (0.0870–0.3043) | 0.1087 (0.0217–0.1957) | 0.0000 (n=6) | 0.0000 (0.0000–0.0000) | 1.00 |
| checked | personalized_v3 | 18 | 0.8333 (0.6667–1.0000) | 0.8333 (0.6667–1.0000) | 0.4870 (0.3148–0.6546) | 0.9444 (0.8333–1.0000) | 1.0000 (n=2) | 0.0056 (0.0000–0.0167) | 2.78 |
| checked | generic_v3 | 18 | 0.2778 (0.0556–0.5000) | 0.1944 (0.0556–0.3611) | 0.2778 (0.0556–0.5000) | 0.2222 (0.0556–0.4444) | 0.0000 (n=2) | 0.0000 (0.0000–0.0000) | 1.00 |

### Exact McNemar Tests (Personalized V3 vs Generic V3)

| Scope | n | Metric | Discordant (Pers only / Gen only) | Exact McNemar p |
| :--- | ---: | :--- | :--- | ---: |
| all | 46 | article_hit | 30 / 0 | 0.0000 |
| all | 46 | applicability_accuracy | 38 / 0 | 0.0000 |
| checked | 18 | article_hit | 10 / 0 | 0.0020 |
| checked | 18 | applicability_accuracy | 13 / 0 | 0.0002 |

### By-Topic Comparison (All Scope, n=46)

| Topic | n | Pers Hit | Gen Hit | Pers Recall | Gen Recall | Pers Applicability | Gen Applicability |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| deadlines | 3 | 1.0000 | 0.0000 | 1.0000 | 0.0000 | 1.0000 | 0.0000 |
| dismissed | 9 | 0.7778 | 0.0000 | 0.6019 | 0.0000 | 0.8889 | 0.0000 |
| injury | 2 | 1.0000 | 0.0000 | 1.0000 | 0.0000 | 1.0000 | 0.0000 |
| leave | 5 | 0.8000 | 0.0000 | 0.7000 | 0.0000 | 1.0000 | 0.0000 |
| overtime | 5 | 0.6000 | 0.0000 | 0.6000 | 0.0000 | 1.0000 | 0.0000 |
| pregnancy_maternity | 4 | 0.7500 | 0.0000 | 0.7500 | 0.0000 | 0.7500 | 0.0000 |
| resigning | 4 | 0.7500 | 0.0000 | 0.6667 | 0.0000 | 1.0000 | 0.0000 |
| scope | 9 | 1.0000 | 1.0000 | 1.0000 | 0.7778 | 0.8889 | 0.5556 |
| unpaid_wages | 5 | 1.0000 | 0.0000 | 0.9000 | 0.0000 | 1.0000 | 0.0000 |

## Plain Summary

Across 46 scenarios, counterfactual profile edits change system behaviour along the intended axes: changing `work_type` from `regular_employee` to `managerial_employee` or `household_or_private_service` triggers the applicability gate in 74/74 cases (100.0%), changing `role` updates time-limit rules (80.43%) and checklist templates (69.57%) plus prompt framing without altering the applicability gate, and changing `situations` shifts searched chapters in 61.80% of variants. In the personalization ablation, replacing the user's profile with the generic `other_unsure` profile causes the applicability gate to withhold normal rights answers on all scenarios (generic applicability accuracy 0.1087 vs personalized 0.9348, McNemar p = 0.0000; article hit 0.1957 vs 0.8478, McNemar p = 0.0000), with personalized V3 citing a different article set in 41/46 scenarios and selecting a different checklist template in 28/46 scenarios.
