# Error Analysis

## Cause Category Counts by Version (all 46 scenarios)

| Cause Category | V1 | V2 | V3 |
| :--- | ---: | ---: | ---: |
| retrieval_miss | 0 | 8 | 6 |
| over_citation | 9 | 5 | 21 |
| wrong_gate | 7 | 7 | 3 |
| verifier_removed | 0 | 0 | 1 |
| label_disputed | 4 | 2 | 4 |
| other | 20 | 0 | 1 |

## 8 Worst V3 Scenarios (by recall, then precision)

### d03 (dismissed, dev) — `wrong_gate`
- **Question:** A worker stole goods from my shop. Can I dismiss him immediately without notice?
- **Gold articles:** [27]
- **Cited articles:** []
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** wrong_gate
- **Verifier reasons:** None

### d08 (dismissed, dev) — `other`
- **Question:** I want to terminate an employee whose performance is poor. What procedure must I follow?
- **Gold articles:** [28, 34, 35]
- **Cited articles:** [27, 12, 36]
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** other
- **Verifier reasons:** None

### l04 (leave, dev) — `verifier_removed`
- **Question:** My father died. Can I get leave from work?
- **Gold articles:** [81]
- **Cited articles:** []
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** verifier_removed
- **Verifier reasons:** Quote not found verbatim in Article 81

### o04 (overtime, heldout) — `retrieval_miss`
- **Question:** My supervisor told me to work on a public holiday without extra pay. Is that allowed?
- **Gold articles:** [75]
- **Cited articles:** [68, 67, 12, 163]
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** retrieval_miss
- **Verifier reasons:** None

### o05 (overtime, dev) — `retrieval_miss`
- **Question:** I work six days a week in a shop without a rest day. What does the law say about weekly rest?
- **Gold articles:** [69]
- **Cited articles:** [61, 67, 163]
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** retrieval_miss
- **Verifier reasons:** None

### p02 (pregnancy_maternity, heldout) — `wrong_gate`
- **Question:** How many days of maternity leave do I get before and after the birth?
- **Gold articles:** [88]
- **Cited articles:** []
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** wrong_gate
- **Verifier reasons:** None

### r04 (resigning, dev) — `retrieval_miss`
- **Question:** I am on probation. Can I leave or be dismissed without notice during this period?
- **Gold articles:** [11]
- **Cited articles:** [31, 34, 36, 12, 33]
- **Recall:** 0.00 | **Precision:** 0.00 | **Category:** retrieval_miss
- **Verifier reasons:** Quote not found verbatim in Article 45

### d01 (dismissed, dev) — `retrieval_miss`
- **Question:** My employer ended my contract today without notice and without giving any reason. What can I do?
- **Gold articles:** [27, 43]
- **Cited articles:** [32, 31, 27, 36, 163]
- **Recall:** 0.50 | **Precision:** 0.20 | **Category:** retrieval_miss
- **Verifier reasons:** Quote not found verbatim in Article 27

## Scenarios Where V3 Article Hit < V2 Article Hit

- **d03** (dismissed, dev) — `wrong_gate` | Gold: [27] | V3 cited: [] | Verifier reasons: None
- **d08** (dismissed, dev) — `other` | Gold: [28, 34, 35] | V3 cited: [27, 12, 36] | Verifier reasons: None
- **o04** (overtime, heldout) — `retrieval_miss` | Gold: [75] | V3 cited: [68, 67, 12, 163] | Verifier reasons: None
- **o05** (overtime, dev) — `retrieval_miss` | Gold: [69] | V3 cited: [61, 67, 163] | Verifier reasons: None
- **l04** (leave, dev) — `verifier_removed` | Gold: [81] | V3 cited: [] | Verifier reasons: Quote not found verbatim in Article 81
- **r04** (resigning, dev) — `retrieval_miss` | Gold: [11] | V3 cited: [31, 34, 36, 12, 33] | Verifier reasons: Quote not found verbatim in Article 45
- **p02** (pregnancy_maternity, heldout) — `wrong_gate` | Gold: [88] | V3 cited: [] | Verifier reasons: None
