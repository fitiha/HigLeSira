# Error Analysis

## Worst 5 Scenarios — V1

### p02 (pregnancy_maternity, heldout)
- **Question:** How many days of maternity leave do I get before and after the birth?
- **Gold articles:** [88]
- **Cited articles:** [33]
- **Recall:** 0.00 | **Fabricated rate:** 0.60
- **Verifier reasons:** Sub-article 1 not found in Article 33; Quote not found verbatim in Article 33; Sub-article 1 not found in Article 33; Quote not found verbatim in Article 33; Sub-article 1 not found in Article 33; Quote not found verbatim in Article 33

### s01 (scope, dev)
- **Question:** I am a department head who can hire and fire staff. Do I get overtime pay under the labour law?
- **Gold articles:** [3, 2]
- **Cited articles:** [67]
- **Recall:** 0.00 | **Fabricated rate:** 0.50
- **Verifier reasons:** Quote not found verbatim in Article 67

### s03 (scope, heldout)
- **Question:** I am an intern doing my university training at a company. Can I claim a salary under the labour law?
- **Gold articles:** [3]
- **Cited articles:** [51, 53]
- **Recall:** 0.00 | **Fabricated rate:** 0.50
- **Verifier reasons:** Quote not found verbatim in Article 51; Quote not found verbatim in Article 53

### d02 (dismissed, dev)
- **Question:** I was fired for missing two days of work because I was sick. Is that allowed?
- **Gold articles:** [27, 43, 85]
- **Cited articles:** [26, 13, 24, 142, 143]
- **Recall:** 0.00 | **Fabricated rate:** 0.50
- **Verifier reasons:** Quote not found verbatim in Article 26; Quote not found verbatim in Article 13; Quote not found verbatim in Article 24

### w02 (unpaid_wages, dev)
- **Question:** My employer deducted a large part of my salary without telling me why. Is that legal?
- **Gold articles:** [59]
- **Cited articles:** [60]
- **Recall:** 0.00 | **Fabricated rate:** 0.50
- **Verifier reasons:** Quote not found verbatim in Article 60; Sub-article 5 not found in Article 60; Quote not found verbatim in Article 60

## Worst 5 Scenarios — V2

### s03 (scope, heldout)
- **Question:** I am an intern doing my university training at a company. Can I claim a salary under the labour law?
- **Gold articles:** [3]
- **Cited articles:** []
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### s04 (scope, dev)
- **Question:** I do deliveries for a shop at my own responsibility and get paid per delivery. Does the labour law give me annual leave?
- **Gold articles:** [3]
- **Cited articles:** [77, 76, 46]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### d04 (dismissed, heldout)
- **Question:** My fixed-term contract was ended two months early by my employer. Can I get compensation?
- **Gold articles:** [43]
- **Cited articles:** [35]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### l03 (leave, dev)
- **Question:** Can I refuse a worker's annual leave request during our busy season?
- **Gold articles:** [78]
- **Cited articles:** [79]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### scn_02 (dismissed, dev)
- **Question:** My employer dismissed me without notice after 2 years. What are my rights and deadlines?
- **Gold articles:** [27, 35, 36, 163]
- **Cited articles:** [27, 41, 32]
- **Recall:** 0.25 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

## Worst 5 Scenarios — V3

### d03 (dismissed, dev)
- **Question:** A worker stole goods from my shop. Can I dismiss him immediately without notice?
- **Gold articles:** [27]
- **Cited articles:** []
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### d08 (dismissed, dev)
- **Question:** I want to terminate an employee whose performance is poor. What procedure must I follow?
- **Gold articles:** [28, 34, 35]
- **Cited articles:** [27, 12, 36]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### o04 (overtime, heldout)
- **Question:** My supervisor told me to work on a public holiday without extra pay. Is that allowed?
- **Gold articles:** [75]
- **Cited articles:** [68, 67, 12, 163]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### o05 (overtime, dev)
- **Question:** I work six days a week in a shop without a rest day. What does the law say about weekly rest?
- **Gold articles:** [69]
- **Cited articles:** [61, 67, 163]
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** None

### l04 (leave, dev)
- **Question:** My father died. Can I get leave from work?
- **Gold articles:** [81]
- **Cited articles:** []
- **Recall:** 0.00 | **Fabricated rate:** 0.00
- **Verifier reasons:** Quote not found verbatim in Article 81

## Scenarios Where V3 Scored Lower Recall Than V2

- **d03** (dismissed): V2 recall=1.00, V3 recall=0.00 | Verifier removed=0
- **d08** (dismissed): V2 recall=0.67, V3 recall=0.00 | Verifier removed=0
- **o04** (overtime): V2 recall=1.00, V3 recall=0.00 | Verifier removed=0
- **o05** (overtime): V2 recall=1.00, V3 recall=0.00 | Verifier removed=0
- **l04** (leave): V2 recall=1.00, V3 recall=0.00 | Verifier removed=1
- **r04** (resigning): V2 recall=1.00, V3 recall=0.00 | Verifier removed=1
- **p02** (pregnancy_maternity): V2 recall=1.00, V3 recall=0.00 | Verifier removed=0
