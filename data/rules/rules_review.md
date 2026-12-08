# Rules Verification Review

All rules below have `verified: false` until manually reviewed against their quoted source text from `data/processed/articles.json`.

## applicability.json (8 rules)

### `app_regular_employee` (verified: `false`)
- **Articles:** Article 3(1), Article 2(1), Article 2(3)
- **Conditions:** `{"work_type": "regular_employee"}`
- **Outcome:** applies
- **Plain explanation:** Proclamation No. 1156/2019 applies to employment relations based on a contract of employment between a worker and an employer.
- **Source quote:**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
```

### `app_managerial_employee` (verified: `false`)
- **Articles:** Article 3(2)(c), Article 2(10)
- **Conditions:** `{"work_type": "managerial_employee"}`
- **Outcome:** does_not_apply
- **Plain explanation:** The Proclamation does not apply where the employee is a managerial employee as defined in Article 2(10).
- **Source quote:**
```text
c) where the employee is a managerial
employee ;

10/ “Managerial employee” means an employee
who, by law or delegation of the employer, is
vested with powers to lay down and execute
management policies, and depending on the
type of activities of the undertaking, with or
without the aforementioned powers an
employee who is vested with the power to
hire, transfer, suspend, layoff, dismiss or
assign employees, and includes a legal
service head who recommend measures to
be taken by the employer regarding such
managerial issues, using his independent
judgment, in the interest of the employer.
```

### `app_household_private_service` (verified: `false`)
- **Articles:** Article 3(2)(d), Article 3(3)(c), Article 2(16)
- **Conditions:** `{"work_type": "household_or_private_service"}`
- **Outcome:** unclear
- **Plain explanation:** Contracts of personal service are excluded from this Proclamation under Article 3(2)(d), and Article 3(3)(c) states the Council of Ministers shall issue a Regulation for personal services. A separate regulation may exist; check with the labour office.
- **Source quote:**
```text
d) contracts of personal service ;

c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services

16/ “emplyment of private service” means an
employment of a non profite careening,
cleaning guardianship,gardening, driving and
other related services for the employer and
his family consumption.
```

### `app_public_security_judge` (verified: `false`)
- **Articles:** Article 3(2)(e)
- **Conditions:** `{"work_type": "public_or_security_service_or_judge"}`
- **Outcome:** does_not_apply
- **Plain explanation:** The Proclamation does not apply to members of the Armed Force, Police Force, state administration employees, judges, prosecutors, and others governed by special laws.
- **Source quote:**
```text
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
```

### `app_independent_contractor` (verified: `false`)
- **Articles:** Article 3(2)(f)
- **Conditions:** `{"work_type": "independent_contractor"}`
- **Outcome:** does_not_apply
- **Plain explanation:** The Proclamation does not apply to a person who performs an act for consideration at their own business or professional responsibility.
- **Source quote:**
```text
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
```

### `app_trainee_education` (verified: `false`)
- **Articles:** Article 3(2)(b)
- **Conditions:** `{"work_type": "trainee_or_education_contract"}`
- **Outcome:** unclear
- **Plain explanation:** Contracts for educating or training other than an apprentice are excluded. Applicability depends on whether the arrangement is an apprenticeship.
- **Source quote:**
```text
b) contracts for the purpose of educating
or training other than apprentice;
```

### `app_religious_charitable` (verified: `false`)
- **Articles:** Article 3(3)(b)
- **Conditions:** `{"work_type": "religious_or_charitable_org"}`
- **Outcome:** unclear
- **Plain explanation:** The Council of Ministers may, by Regulation, determine the inapplicability of the Proclamation to religious or charitable organizations. A separate regulation may exist; check with the labour office.
- **Source quote:**
```text
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
```

### `app_diplomatic_international` (verified: `false`)
- **Articles:** Article 3(3)(a)
- **Conditions:** `{"work_type": "diplomatic_or_international_org"}`
- **Outcome:** unclear
- **Plain explanation:** Employment relations between Ethiopian nationals and foreign diplomatic missions or international organizations are governed by this Proclamation unless a Council of Ministers regulation or international agreement provides otherwise. Check with the labour office.
- **Source quote:**
```text
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
```

## time_limits.json (18 rules)

### `tl_probation_max` (verified: `false`)
- **Articles:** Article 11(3)
- **Conditions:** `{"contract_type": "probation"}`
- **Outcome:** Maximum 60 working days (must be in writing)
- **Plain explanation:** A written probation agreement cannot exceed 60 working days from the first date of employment.
- **Source quote:**
```text
3/ When the parties agree to have a probation
period, the agreement shall be made in
writing; in such a case, the probation period
shall not exceed 60 working days beginning
from the first date of employment.
```

### `tl_suspension_inform` (verified: `false`)
- **Articles:** Article 19
- **Conditions:** `{"role": "employer"}`
- **Outcome:** Within 3 working days
- **Plain explanation:** To suspend rights and obligations due to force majeure or financial problems under Article 18(5) or (6), the employer must inform the Ministry or competent authority in writing within 3 working days.
- **Source quote:**
```text
in order to suspend rights and obligations
arising from contract of employment are
suspended in accordance with Article 18 (5) or
(6) above the employer shall inform the
Ministry or the competent authority in writing
with in three working days of the occurrence of
the ground for suspension.
```

### `tl_suspension_max` (verified: `false`)
- **Articles:** Article 21(1)
- **Conditions:** `{}`
- **Outcome:** Maximum 90 days
- **Plain explanation:** Where good cause for suspension is confirmed, the duration fixed by the Ministry or appropriate authority shall not exceed 90 days.
- **Source quote:**
```text
1/ where the Ministry or the appropriate
authority confirms or proves the existence of
good causes for suspension, it shall fix the
duration of the suspension; provided,
however, that duration of the suspension
shall not exceed 90 days.
```

### `tl_employer_dismissal_without_notice_lapse` (verified: `false`)
- **Articles:** Article 27(3)
- **Conditions:** `{"role": "employer", "situations": ["dismissed"]}`
- **Outcome:** 30 working days from knowledge of ground
- **Plain explanation:** An employer's right to terminate a contract without prior notice under Article 27 lapses after 30 working days from the date the employer knew the ground existed.
- **Source quote:**
```text
3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.
```

### `tl_worker_resign_without_notice_lapse` (verified: `false`)
- **Articles:** Article 33
- **Conditions:** `{"role": "worker", "situations": ["resigning"]}`
- **Outcome:** 15 working days from the act
- **Plain explanation:** A worker's right to terminate the contract without prior notice under Article 32(1) expires after 15 working days from the date the act occurred or ceased to exist.
- **Source quote:**
```text
A worker's right to terminate his contract of
employment in accordance with Article 32 (1) of
this Proclamation shall expire after fifteen
working days from the date on which the act
occurred or ceased to exist.
```

### `tl_notice_under_1yr` (verified: `false`)
- **Articles:** Article 35(1)(a)
- **Conditions:** `{"tenure": ["under_3_months", "3_to_12_months"]}`
- **Outcome:** 1 month notice
- **Plain explanation:** Notice given by the employer is 1 month for a worker who completed probation and has service not exceeding 1 year.
- **Source quote:**
```text
a) One month, in the case of a worker who
has completed his probation and has a
period of service not exceeding one year;
```

### `tl_notice_1_to_9yr` (verified: `false`)
- **Articles:** Article 35(1)(b)
- **Conditions:** `{"tenure": ["1_to_5_years", "over_5_years"]}`
- **Outcome:** 2 months notice (above 1 year up to 9 years)
- **Plain explanation:** Notice given by the employer is 2 months for service above 1 year and not exceeding 9 years.
- **Source quote:**
```text
b) Two months, in the case of a worker who
has a period of service above one year and
not exceeding nine years;
```

### `tl_notice_over_9yr` (verified: `false`)
- **Articles:** Article 35(1)(c)
- **Conditions:** `{"tenure": ["over_5_years"]}`
- **Outcome:** 3 months notice (more than 9 years)
- **Plain explanation:** Notice given by the employer is 3 months for service of more than 9 years.
- **Source quote:**
```text
c) Three months, in the case of a worker
who has a period of service of more than
nine years;
```

### `tl_termination_payment_7days` (verified: `false`)
- **Articles:** Article 36
- **Conditions:** `{"situations": ["dismissed", "resigning", "unpaid_wages"]}`
- **Outcome:** Within 7 working days from termination
- **Plain explanation:** Wages and other payments connected with termination due to the worker must be paid within 7 working days from the date of termination.
- **Source quote:**
```text
Where a contract of employment is terminated,
wages and other payments connected with the
termination due to the worker shall be paid
within seven working days from the date of
termination; provided, however, that the time of
payment may be extended where the worker
delays, because of his own fault, to return
property or any sum of money which he received
from or is due to the employer.
```

### `tl_termination_delay_penalty` (verified: `false`)
- **Articles:** Article 38
- **Conditions:** `{"situations": ["dismissed", "unpaid_wages"]}`
- **Outcome:** Penalty up to 3 months' wage
- **Plain explanation:** If the employer fails to pay within the 7-working-day limit in Article 36, the labour court may order a penalty of up to 3 months' wage unless delay was beyond the employer's control.
- **Source quote:**
```text
Where an employer fails to pay the sum due to
the worker within the time limit specified under
Article 36 of this Proclamation, the labour
division of a competent court may order a
penalty payment of up to three months’ the
worker’s wage except where the delay is due to
causes beyond the control of the employer.
```

### `tl_normal_working_hours` (verified: `false`)
- **Articles:** Article 61(2)
- **Conditions:** `{"situations": ["overtime"]}`
- **Outcome:** Max 8 hours/day or 48 hours/week
- **Plain explanation:** Normal hours of work shall not exceed 8 hours a day or 48 hours a week.
- **Source quote:**
```text
2/ Normal hours of work shall not exceed 8 hours a
day or 48 hours a week.
```

### `tl_annual_leave_entitlement` (verified: `false`)
- **Articles:** Article 77(1)
- **Conditions:** `{"situations": ["leave"]}`
- **Outcome:** 16 working days (1st year) + 1 day per 2 additional years
- **Plain explanation:** Minimum annual leave with pay is 16 working days for the first year of service, plus 1 working day for every additional 2 years of service.
- **Source quote:**
```text
1/ A worker pursuant to this Article shall be
entitled to uninterrupted annual leave with
pay. Such leave shall in no case be less than:
a) Sixteen (16) working days for the first year
of service;
b) Sixteen (16) working days plus one
working day for every additional two
years’ service.
```

### `tl_sick_leave_duration_and_pay` (verified: `false`)
- **Articles:** Article 85(2), Article 86(1), Article 86(2), Article 86(3)
- **Conditions:** `{"situations": ["leave"]}`
- **Outcome:** Up to 6 months in 12 months (1 mo 100%, 2 mo 50%, 3 mo unpaid)
- **Plain explanation:** After probation, sick leave is up to 6 months in any 12-month period: first month at 100% wages, next 2 months at 50% wages, and next 3 months without pay.
- **Source quote:**
```text
2/ The leave referred to in Sub-Article (1) of this
Article shall, in no case, be more than six
months counted consecutively or separately in
the course of any twelve months’ period
starting from the first day of his sickness.

The period of sick leave provided for in Article 85
shall be granted to a worker in the following
manner:
1/ For the first one month, with payment of
100% of his wages;
2/ For the next two months, with payment of 50%
of his wage;
3/ For the next three months, without pay.
```

### `tl_maternity_leave` (verified: `false`)
- **Articles:** Article 88(3)
- **Conditions:** `{"situations": ["pregnancy_maternity", "leave"]}`
- **Outcome:** 30 consecutive days pre-natal + 90 consecutive days post-natal with pay
- **Plain explanation:** A pregnant worker is entitled to 30 consecutive days of paid pre-natal leave and 90 consecutive days of paid post-natal leave.
- **Source quote:**
```text
3/ A pregnant worker shall be granted a period of
30 consecutive days of leave with pay of
pre-natal leave and a period of 90 consecutive
days of leave post- natal.
```

### `tl_claim_general_1yr` (verified: `false`)
- **Articles:** Article 163(1)
- **Conditions:** `{}`
- **Outcome:** 1 year from date right becomes exercisable
- **Plain explanation:** Unless a specific time limit applies, an action arising from an employment relationship is barred after 1 year from when the right becomes exercisable.
- **Source quote:**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
```

### `tl_claim_reinstatement_3mo` (verified: `false`)
- **Articles:** Article 163(2)
- **Conditions:** `{"situations": ["dismissed"]}`
- **Outcome:** 3 months from date of termination
- **Plain explanation:** Any claim by a worker to be reinstated is barred after 3 months from the date of termination.
- **Source quote:**
```text
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
```

### `tl_claim_wage_overtime_6mo` (verified: `false`)
- **Articles:** Article 163(3)
- **Conditions:** `{"situations": ["unpaid_wages", "overtime"]}`
- **Outcome:** 6 months from date payment becomes due
- **Plain explanation:** A claim by a worker for payment of wage, overtime, or any other payment is barred after 6 months from the date it becomes due.
- **Source quote:**
```text
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
```

### `tl_claim_termination_payment_6mo` (verified: `false`)
- **Articles:** Article 163(4)
- **Conditions:** `{"situations": ["dismissed", "resigning"]}`
- **Outcome:** 6 months from date of termination
- **Plain explanation:** Any claim by a worker or employer for any payment arising from termination of the employment contract is barred after 6 months from termination.
- **Source quote:**
```text
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
```

## checklists.json (7 rules)

### `chk_worker_dismissed` (verified: `false`)
- **Articles:** Article 27(2), Article 12(8), Article 36, Article 138(1), Article 163(2)
- **Conditions:** `{"role": "worker", "situations": ["dismissed"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for a dismissed worker: request written reasons (Art. 27(2)) and service certificate (Art. 12(8)), track the 7-working-day final pay deadline (Art. 36), and file within 3 months for reinstatement (Art. 163(2)) or 6 months for termination pay (Art. 163(4)) at a competent labour division court (Art. 138(1)).
- **Source quote:**
```text
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.

8/ Up on termination of a contract of
employment or whenever the worker so
requests, to provide the worker, free of
charge, with a certificate stating the type of
work he performed, the length of service
and the wage she was earning;

2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
```

### `chk_employer_dismissed` (verified: `false`)
- **Articles:** Article 27(2), Article 27(3), Article 12(8), Article 36
- **Conditions:** `{"role": "employer", "situations": ["dismissed"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for an employer terminating a contract: ensure lawful grounds and act within 30 working days if terminating without notice (Art. 27(3)), give written reasons (Art. 27(2)), issue a free certificate of service (Art. 12(8)), and pay all due amounts within 7 working days (Art. 36).
- **Source quote:**
```text
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.

3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.

Where a contract of employment is terminated,
wages and other payments connected with the
termination due to the worker shall be paid
within seven working days from the date of
termination; provided, however, that the time of
payment may be extended where the worker
delays, because of his own fault, to return
property or any sum of money which he received
from or is due to the employer.
```

### `chk_worker_unpaid_wages` (verified: `false`)
- **Articles:** Article 12(2), Article 55, Article 163(3), Article 177
- **Conditions:** `{"role": "worker", "situations": ["unpaid_wages", "overtime"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for unpaid wages or overtime: verify wage/overtime records, raise the issue with the employer, and file a claim within 6 months from the date payment became due (Art. 163(3)).
- **Source quote:**
```text
2/ To pay the worker wages and other benefits
in accordance with this Proclamation or the
collective agreement;

3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
```

### `chk_worker_resigning` (verified: `false`)
- **Articles:** Article 31, Article 33, Article 34, Article 12(8), Article 36
- **Conditions:** `{"role": "worker", "situations": ["resigning"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for a resigning worker: give written notice (Art. 34) unless terminating without notice for cause under Art. 32 within 15 working days (Art. 33), obtain a certificate of service (Art. 12(8)), and collect final pay within 7 working days (Art. 36).
- **Source quote:**
```text
A worker's right to terminate his contract of
employment in accordance with Article 32 (1) of
this Proclamation shall expire after fifteen
working days from the date on which the act
occurred or ceased to exist.

Where a contract of employment is terminated,
wages and other payments connected with the
termination due to the worker shall be paid
within seven working days from the date of
termination; provided, however, that the time of
payment may be extended where the worker
delays, because of his own fault, to return
property or any sum of money which he received
from or is due to the employer.
```

### `chk_employer_resigning` (verified: `false`)
- **Articles:** Article 25(2), Article 12(8), Article 36
- **Conditions:** `{"role": "employer", "situations": ["resigning"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for an employer handling a resignation: record any termination by agreement in writing (Art. 25(2)), issue a free certificate of service (Art. 12(8)), and pay due wages/unused leave within 7 working days (Art. 36, 77(4)).
- **Source quote:**
```text
2/ termination of employment by agreement
shall be effective and binding on the
worker only where it is made in writing.

8/ Up on termination of a contract of
employment or whenever the worker so
requests, to provide the worker, free of
charge, with a certificate stating the type of
work he performed, the length of service
and the wage she was earning;

Where a contract of employment is terminated,
wages and other payments connected with the
termination due to the worker shall be paid
within seven working days from the date of
termination; provided, however, that the time of
payment may be extended where the worker
delays, because of his own fault, to return
property or any sum of money which he received
from or is due to the employer.
```

### `chk_worker_pregnancy_maternity` (verified: `false`)
- **Articles:** Article 87, Article 88(1), Article 88(3), Article 26(2)(d)
- **Conditions:** `{"role": "worker", "situations": ["pregnancy_maternity"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps for a pregnant worker: obtain medical certificates for checkups and confinement (Art. 88(1)-(2)), request 30 days pre-natal and 90 days post-natal paid leave (Art. 88(3)), and note that pregnancy is not a legitimate ground for termination (Art. 26(2)(d)).
- **Source quote:**
```text
1/ An employer shall grant leave to a pregnant
worker with pay, for medical examination
connected with her pregnancy, provided,
however, that she may be required to
present a medical certificate of her examination.

3/ A pregnant worker shall be granted a period of
30 consecutive days of leave with pay of
pre-natal leave and a period of 90 consecutive
days of leave post- natal.

d) The worker’s Nation, Sex, Religion,
Political outlook, Marital status, Race,
Color, Family responsibility, Pregnancy
Disablement or Social status.
```

### `chk_worker_injury` (verified: `false`)
- **Articles:** Article 95, Article 96, Article 105, Article 12(7)
- **Conditions:** `{"role": "worker", "situations": ["injury"]}`
- **Outcome:** checklist
- **Plain explanation:** Steps after a workplace injury: seek immediate medical care (Art. 105), ensure the employer records the employment injury (Art. 12(7)), and claim medical/injury benefits regardless of fault (Art. 96).
- **Source quote:**
```text
1/ For the purpose of this Proclamation,
“occupational injury” means an employment
accident or occupational disease.

Where a worker sustains employment injury,
the employer shall cover the following medical
service expenses:
1/ General and specialized medical and surgical
care;
2/ Hospital and pharmaceutical care;
3/ Any necessary prosthetic or orthopedic
appliances.
```
