# Follow-up & Screening Questions Review Sheet

> **Status:** `pending human review` — Verify each question and its cited article references against `data/processed/articles.json`.

## 1. Work-Type Screening Questions (`data/adapt/screening_rules.json`)

| ID | Question | Why Shown | Article References | Mapping |
| :--- | :--- | :--- | :--- | :--- |
| `scr_managerial` | Can you hire, dismiss, or assign staff, or set management policies? | This changes whether the law applies (Article 2(10) and Article 3(2)(c)). | Article 2(10), Article 3(2)(c) | Yes -> `managerial_employee` |
| `scr_household` | Is your job care, cleaning, guarding, gardening, or driving for a family's home? | This changes whether the law applies (Article 2(16) and Article 3(2)(d)). | Article 2(16), Article 3(2)(d), Article 3(3)(c) | Yes -> `household_or_private_service` |
| `scr_independent` | Do you perform this work at your own business or professional risk? | This changes whether the law applies (Article 3(2)(f)). | Article 3(2)(f) | Yes -> `independent_contractor` |
| `scr_trainee` | Is this contract for upbringing, treatment, care, or education/training (not an apprentice)? | This changes whether the law applies (Article 3(2)(a)-(b)). | Article 3(2)(a), Article 3(2)(b) | Yes -> `trainee_or_education_contract` |

## 2. Situation Follow-Up Questions (`data/adapt/followup_rules.json`)

| ID | Situation | Question | Why Shown | Article References | Effect |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fu_dismissed_probation` | `dismissed` | Did this dismissal happen during your probation period? | This changes which articles apply (Article 11(5) allows termination without notice during probation). | Article 11(5) | Yes -> sets `contract_type = probation` (inferred) + fact line |
| `fu_dismissed_notice` | `dismissed` | Was prior written notice given before termination? | This changes which articles apply (notice vs termination without notice under Articles 27, 34, 35). | Article 27, Article 34, Article 35 | Appends fact line |
| `fu_dismissed_reason` | `dismissed` | Did the employer give a written reason for the dismissal? | This changes which articles apply (written statement requirement under Article 27(2) and grounds under Article 28). | Article 27(2), Article 28 | Appends fact line |
| `fu_wages_months` | `unpaid_wages` | How many months of wages are unpaid? | This changes which time-limit rules apply (6-month wage claim limit in Article 163(3) and payment rules in Article 58). | Article 58, Article 163(3) | Appends fact line |
| `fu_resign_notice` | `resigning` | Was prior written notice given before resigning? | This changes which articles apply (resignation with notice under Article 31 vs without notice for good cause under Article 32). | Article 31, Article 32 | Appends fact line |
