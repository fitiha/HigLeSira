# Ready-to-Paste Evaluation Tables

## Table 1: Main Metrics (All Labelled Scenarios, Split = all)

| Version | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Fabricated Rate (95% CI) | Applicability Acc | Deadline Acc | Removed |
| :--- | ---: | :--- | :--- | :--- | :--- | ---: | :--- | ---: |
| v1 | 46 | 0.5870 (0.4348–0.7391) | 0.4692 (0.3496–0.5870) | 0.3776 (0.2725–0.4953) | 0.4899 (0.4367–0.5518) | 0.8478 | 0.3333 (n=6) | 0 |
| v2 | 46 | 0.9130 (0.8261–0.9783) | 0.7917 (0.6993–0.8786) | 0.8225 (0.7319–0.9130) | 0.0357 (0.0000–0.0901) | 0.8478 | 0.8333 (n=6) | 0 |
| v3_pre_verifier | 46 | 0.8696 (0.7609–0.9565) | 0.8062 (0.7065–0.8967) | 0.5022 (0.4033–0.6105) | 0.0389 (0.0070–0.0889) | 0.9348 | 1.0000 (n=6) | 0 |
| v3 | 46 | 0.8478 (0.7391–0.9348) | 0.7844 (0.6848–0.8822) | 0.4848 (0.3866–0.5935) | 0.0000 (0.0000–0.0000) | 0.9348 | 1.0000 (n=6) | 9 |

## Table 2: Retrieval Ablation (All Labelled Scenarios)

| Method | n | Recall@5 | Hit@1 |
| :--- | ---: | ---: | ---: |
| bm25_only | 46 | 0.5272 | 0.3913 |
| vector_only | 46 | 0.8333 | 0.8043 |
| hybrid_global | 46 | 0.7989 | 0.5870 |
| scoped_hybrid_no_expand | 46 | 0.8406 | 0.5435 |
| scoped_hybrid_with_expand | 46 | 0.8261 | 0.5435 |
