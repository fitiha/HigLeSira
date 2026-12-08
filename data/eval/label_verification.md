# Evaluation Label Verification Sheet

Total scenarios: 46 (all currently `draft`; held-out first, then dev grouped by topic).

## t02 | split: heldout | topic: deadlines | role: worker
- **Question:** How long do I have to claim unpaid overtime?
- **Draft `gold_articles`:** 163
- **Draft `gold_deadline_articles`:** 163
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 163: Period of Limitation**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
5/ The relevant law shall be applicable to the
period of limitation which is not covered
under this Proclamation.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d04 | split: heldout | topic: dismissed | role: worker
- **Question:** My fixed-term contract was ended two months early by my employer. Can I get compensation?
- **Draft `gold_articles`:** 43
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 43: Reinstatement or Compensation of a Worker in the Case of unlawful termination**
```text
1/ Where a contract of employment is
terminated because of those grounds
mentioned under Article 26 (2) of this
Proclamation, the employer shall be obliged
to reinstate the worker; provided, however,
that the worker shall be compensated if he
wishes to quit his employment.
2/ Without prejudice to Sub-Article (1) of this
Article, where a contract of employment is
terminated contrary to the provisions of
Articles 24, 25, 27, 28 and 29 of this
Proclamation, the labour dispute settlement
tribunal may order the reinstatement of the
worker or the payment of compensation.
3/ Notwithstanding Sub-Article (2) of this
Article, the labour tribunal may affirm the
termination of the worker upon payment of
compensation even if the worker requests
for re-instatement where the tribunal is of
the view that the maintenance of the
particular worker and employer relations,
by its nature or due to the controversy of the
parties concerned, is likely to give rise to
serious difficulties. Similarly, where a
worker who, after obtaining judgment of
reinstatement declines to be re-instated, the
tribunal may order the termination of the
worker upon payment of compensation
for the inconvenience he sustained having
regard to the nature of the work and other
circumstances of the case.
4/ The compensation to be paid under Sub-
Article (1), (2) or (3) of this Article to a
worker who is not reinstated shall, in
addition to the severance pay referred to in
Article 40 of this Proclamation, be:
a) In the case of a contract of employment for
an indefinite period, 180 times the average
daily wages and a sum equal to his wage
for the appropriate notice period in
accordance with Article 44 of this
Proclamation;
b) In the case of a contract of employment for a
definite period or for piecework, a sum equal
to the wages which he would have obtained
if the contract of employment has continued up
to its date of expiry or completion of the work;
provided, however, that such compensation
shall not exceed 180 times his average daily
wage. The provisions of sub-article (4) of this
Article shall also be applicable to a worker
covered by the relevant pension law.
5/ Where the First Instance Court orders the
reinstatement of the worker in accordance
with Sub-Article (1) or (2) of this Article, the
court shall order back-pay of wage for a
period not exceeding 6 months. Where the
decision of reinstatement is confirmed by the
appellate Court, it shall order back pay of
wage for a period not exceeding one year.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## i02 | split: heldout | topic: injury | role: worker
- **Question:** A coworker died in a workplace accident. What do his family members receive?
- **Draft `gold_articles`:** 110
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 110: Dependents’ Benefits**
```text
1/ Where a worker or an apprentice dies as a
result of an employment injury, the
following benefits shall be payable to
dependes:
a) Dependents’ compensation in accordance
with the provisions of Sub-Articles (2)
and (3) of this Article; and
b) Unless the amount stipulated by the
provisions of a collective agreement or
work rules is higher, payment for funeral
expenses shall be in no case less than
two month wages of the worker.
2/ The following shall be considered as
dependents:
a) The widow or widower;
b) Children of the deceased who are under
18 years old; and
c) Any parent who was being supported by
the deceased.
3) The amount of the dependents’ benefit for
workers not covered by the pension scheme,
shall be a sum equal to five times the annual
salary of the deceased and shall be paid by
the employer in lump sum in accordance
with the following proportion:
a) 50% for the widow or widower;
b) 10% each for the deceased’s children
who are below the age of 18 years old;
c) 10% each for the deceased’s parents
who were being supported by him.
4/ If the total of dependents' benefit calculated
in accordance with Sub-Article (3) of this
Article is in excess of 100% of the total
amount to be apportioned, the amount of
compensation for each dependent shall,
without affecting the share of the widow or
widower, be proportionately reduced to
100%. If the total amount of
dependents’ compensation is less than
100% of the total amount to be
apportioned, the amount of
compensation of each dependent shall
be proportionately increased to make it
100%.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## l02 | split: heldout | topic: leave | role: worker
- **Question:** How many days of annual leave do I get after six years of service?
- **Draft `gold_articles`:** 77
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 77: Amount of Annual Leave**
```text
1/ A worker pursuant to this Article shall be
entitled to uninterrupted annual leave with
pay. Such leave shall in no case be less than:
a) Sixteen (16) working days for the first year
of service;
b) Sixteen (16) working days plus one
working day for every additional two
years’ service.
2/ The wage a worker receives during his annual
leave shall be equal to what he would have
received if he had continued to work.
3/ For purpose of determining the qualifying
period of service required for the entitlement
of an annual leave, 26 days of service in an
undertaking shall be deemed to be equivalent
to one month of employment.
4/ A worker whose contract of employment is
terminated pursuant to this Proclamation shall
be entitled to his pay for the leave he has not
taken.
5/ Where the length of service of a worker is
below one year, the worker shall be entitled
to an annual leave proportional to the length
of his service.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## o04 | split: heldout | topic: overtime | role: worker
- **Question:** My supervisor told me to work on a public holiday without extra pay. Is that allowed?
- **Draft `gold_articles`:** 75
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 75: Payment for Working on Public Holidays**
```text
1) A worker shall be paid his hourly wages
multiplied by two for each hour of work on a
public holiday.
2) Where a public holiday coincides with
another public holiday or falls on a rest day
designated by law, a worker shall be entitled
to only one public holiday payment for
working on such a day.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## p02 | split: heldout | topic: pregnancy_maternity | role: worker
- **Question:** How many days of maternity leave do I get before and after the birth?
- **Draft `gold_articles`:** 88
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 88: Maternity Leave**
```text
1/ An employer shall grant leave to a pregnant
worker with pay, for medical examination
connected with her pregnancy, provided,
however, that she may be required to
present a medical certificate of her examination.
2/ A pregnant worker shall, upon the
recommendation of a physician, be entitled to
a leave with pay.
3/ A pregnant worker shall be granted a period of
30 consecutive days of leave with pay of
pre-natal leave and a period of 90 consecutive
days of leave post- natal.
4/ Where a pregnant worker does not deliver
within the 30 working days of her pre-natal
leave, she is entitled to an additional
leave until her confinement in accordance
with Sub-Article (2) of this Article. However,
if birth takes place before the expiry of the
pre-natal leave, the 90 working days of post-
natal leave shall commence.
5/ on any pregnant worker certified her giving up
preganancy by physician shall not be
implemented Article 86 provision of leave
with out pay.
5
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## r03 | split: heldout | topic: resigning | role: employer
- **Question:** A worker left suddenly without notice. Can I claim compensation from him?
- **Draft `gold_articles`:** 45
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 45: Liability of the Worker to Pay Compensation**
```text
1/ A worker who terminates his contract of
employment in disregard of the provisions of
Article 31 or 35(2) of this Proclamation shall be
liable to pay compensation to the employer.
2/ However, the compensation payable by the
worker in accordance with Sub-Article (1) of
this Article shall not exceed 30 days’ wages
of the worker and be payable from the
remaining payment due to the worker.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s03 | split: heldout | topic: scope | role: worker
- **Question:** I am an intern doing my university training at a company. Can I claim a salary under the labour law?
- **Draft `gold_articles`:** 3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** no
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s06 | split: heldout | topic: scope | role: worker
- **Question:** I work as an accountant for a charity organization. Does the labour proclamation apply to my contract?
- **Draft `gold_articles`:** 3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** unclear
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## w03 | split: heldout | topic: unpaid_wages | role: worker
- **Question:** I am paid two weeks late every month. Is there a rule on when wages must be paid?
- **Draft `gold_articles`:** 58
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 58: Time of Payment**
```text
Wages shall be paid at such intervals as a
provided for by law or collective agreement or
work rule or contract of employment.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## t01 | split: dev | topic: deadlines | role: worker
- **Question:** I was dismissed three months ago. Is it too late to file a claim?
- **Draft `gold_articles`:** 163
- **Draft `gold_deadline_articles`:** 163
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 163: Period of Limitation**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
5/ The relevant law shall be applicable to the
period of limitation which is not covered
under this Proclamation.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## t03 | split: dev | topic: deadlines | role: employer
- **Question:** How long after a worker leaves can he still make a wage claim against me?
- **Draft `gold_articles`:** 163
- **Draft `gold_deadline_articles`:** 163
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 163: Period of Limitation**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
5/ The relevant law shall be applicable to the
period of limitation which is not covered
under this Proclamation.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d01 | split: dev | topic: dismissed | role: worker
- **Question:** My employer ended my contract today without notice and without giving any reason. What can I do?
- **Draft `gold_articles`:** 27;43
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 27: Termination of Contract of Employment without Prior Notice**
```text
1/ Unless otherwise determined by a collective
agreement, a contract of employment shall
be terminated without prior notice only on
the following grounds :
a) Unless the reason for being late is justified
by the collective agreement, work rule or
contract of employment, being late for duty
eight times in six months period while
being warned in writing of such a problem;
b) Absence from duty for a total five days in
six months period while being warned in
writing of such a problem; and where the
absence cannot be classified in any of the
leaves provided under the Proclamation;
c) Deceitful or fraudulent conduct in carrying
out his duties;
d) Misappropriation of the property or fund of
the employer with intent to procure for
himself or to a third person unlawful
enrichment;
e) Performance result of a worker,
despite his potential, is persistently below
the qualities and quantities stipulated in
the collective agreement or determined by
the agreement of the parties;
f) Being responsible for brawls or quarrels
at work, having regard to the gravity of
the case;
g) Conviction for an offence where such
conviction renders him incompatible for
the post which he holds;
h) Being responsible for causing damage
intentionally or through gross negligence to any
property of the employer or to another property
which is directly connected with the work of the
Undertaking;
i) Commission of any of the prohibited acts
under Article 14 (2) of this Proclamation;
j) Absence from work due to a court
sentence passed against the worker for
more than thrity days;
k) Commission of other violations stipulated
in a collective agreement as grounds for
terminating contract of employment
without notice.
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.
3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.
4/ The grounds for suspension of a worker from
duty before terminating the contract of
employment of the worker in accordance
with this Article may be determined by
collective agreement; provided, however, that
the duration of such suspension shall not
exceed 30 working days.
```

**Article 43: Reinstatement or Compensation of a Worker in the Case of unlawful termination**
```text
1/ Where a contract of employment is
terminated because of those grounds
mentioned under Article 26 (2) of this
Proclamation, the employer shall be obliged
to reinstate the worker; provided, however,
that the worker shall be compensated if he
wishes to quit his employment.
2/ Without prejudice to Sub-Article (1) of this
Article, where a contract of employment is
terminated contrary to the provisions of
Articles 24, 25, 27, 28 and 29 of this
Proclamation, the labour dispute settlement
tribunal may order the reinstatement of the
worker or the payment of compensation.
3/ Notwithstanding Sub-Article (2) of this
Article, the labour tribunal may affirm the
termination of the worker upon payment of
compensation even if the worker requests
for re-instatement where the tribunal is of
the view that the maintenance of the
particular worker and employer relations,
by its nature or due to the controversy of the
parties concerned, is likely to give rise to
serious difficulties. Similarly, where a
worker who, after obtaining judgment of
reinstatement declines to be re-instated, the
tribunal may order the termination of the
worker upon payment of compensation
for the inconvenience he sustained having
regard to the nature of the work and other
circumstances of the case.
4/ The compensation to be paid under Sub-
Article (1), (2) or (3) of this Article to a
worker who is not reinstated shall, in
addition to the severance pay referred to in
Article 40 of this Proclamation, be:
a) In the case of a contract of employment for
an indefinite period, 180 times the average
daily wages and a sum equal to his wage
for the appropriate notice period in
accordance with Article 44 of this
Proclamation;
b) In the case of a contract of employment for a
definite period or for piecework, a sum equal
to the wages which he would have obtained
if the contract of employment has continued up
to its date of expiry or completion of the work;
provided, however, that such compensation
shall not exceed 180 times his average daily
wage. The provisions of sub-article (4) of this
Article shall also be applicable to a worker
covered by the relevant pension law.
5/ Where the First Instance Court orders the
reinstatement of the worker in accordance
with Sub-Article (1) or (2) of this Article, the
court shall order back-pay of wage for a
period not exceeding 6 months. Where the
decision of reinstatement is confirmed by the
appellate Court, it shall order back pay of
wage for a period not exceeding one year.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d02 | split: dev | topic: dismissed | role: worker
- **Question:** I was fired for missing two days of work because I was sick. Is that allowed?
- **Draft `gold_articles`:** 27;43;85
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 27: Termination of Contract of Employment without Prior Notice**
```text
1/ Unless otherwise determined by a collective
agreement, a contract of employment shall
be terminated without prior notice only on
the following grounds :
a) Unless the reason for being late is justified
by the collective agreement, work rule or
contract of employment, being late for duty
eight times in six months period while
being warned in writing of such a problem;
b) Absence from duty for a total five days in
six months period while being warned in
writing of such a problem; and where the
absence cannot be classified in any of the
leaves provided under the Proclamation;
c) Deceitful or fraudulent conduct in carrying
out his duties;
d) Misappropriation of the property or fund of
the employer with intent to procure for
himself or to a third person unlawful
enrichment;
e) Performance result of a worker,
despite his potential, is persistently below
the qualities and quantities stipulated in
the collective agreement or determined by
the agreement of the parties;
f) Being responsible for brawls or quarrels
at work, having regard to the gravity of
the case;
g) Conviction for an offence where such
conviction renders him incompatible for
the post which he holds;
h) Being responsible for causing damage
intentionally or through gross negligence to any
property of the employer or to another property
which is directly connected with the work of the
Undertaking;
i) Commission of any of the prohibited acts
under Article 14 (2) of this Proclamation;
j) Absence from work due to a court
sentence passed against the worker for
more than thrity days;
k) Commission of other violations stipulated
in a collective agreement as grounds for
terminating contract of employment
without notice.
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.
3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.
4/ The grounds for suspension of a worker from
duty before terminating the contract of
employment of the worker in accordance
with this Article may be determined by
collective agreement; provided, however, that
the duration of such suspension shall not
exceed 30 working days.
```

**Article 43: Reinstatement or Compensation of a Worker in the Case of unlawful termination**
```text
1/ Where a contract of employment is
terminated because of those grounds
mentioned under Article 26 (2) of this
Proclamation, the employer shall be obliged
to reinstate the worker; provided, however,
that the worker shall be compensated if he
wishes to quit his employment.
2/ Without prejudice to Sub-Article (1) of this
Article, where a contract of employment is
terminated contrary to the provisions of
Articles 24, 25, 27, 28 and 29 of this
Proclamation, the labour dispute settlement
tribunal may order the reinstatement of the
worker or the payment of compensation.
3/ Notwithstanding Sub-Article (2) of this
Article, the labour tribunal may affirm the
termination of the worker upon payment of
compensation even if the worker requests
for re-instatement where the tribunal is of
the view that the maintenance of the
particular worker and employer relations,
by its nature or due to the controversy of the
parties concerned, is likely to give rise to
serious difficulties. Similarly, where a
worker who, after obtaining judgment of
reinstatement declines to be re-instated, the
tribunal may order the termination of the
worker upon payment of compensation
for the inconvenience he sustained having
regard to the nature of the work and other
circumstances of the case.
4/ The compensation to be paid under Sub-
Article (1), (2) or (3) of this Article to a
worker who is not reinstated shall, in
addition to the severance pay referred to in
Article 40 of this Proclamation, be:
a) In the case of a contract of employment for
an indefinite period, 180 times the average
daily wages and a sum equal to his wage
for the appropriate notice period in
accordance with Article 44 of this
Proclamation;
b) In the case of a contract of employment for a
definite period or for piecework, a sum equal
to the wages which he would have obtained
if the contract of employment has continued up
to its date of expiry or completion of the work;
provided, however, that such compensation
shall not exceed 180 times his average daily
wage. The provisions of sub-article (4) of this
Article shall also be applicable to a worker
covered by the relevant pension law.
5/ Where the First Instance Court orders the
reinstatement of the worker in accordance
with Sub-Article (1) or (2) of this Article, the
court shall order back-pay of wage for a
period not exceeding 6 months. Where the
decision of reinstatement is confirmed by the
appellate Court, it shall order back pay of
wage for a period not exceeding one year.
```

**Article 85: Duration of Leave**
```text
1/ Where a worker, after having completed his
probation, is rendered incapable of working
due to sickness other than employment
injury, he shall be entitled to a sick leave.
2/ The leave referred to in Sub-Article (1) of this
Article shall, in no case, be more than six
months counted consecutively or separately in
the course of any twelve months’ period
starting from the first day of his sickness.
3/ Where a worker absents himself from work due
to sickness, he shall, except where the
employer is in a position to be aware of the
sickness or it is impractical, notify the
employer on the day following his absence.
4/ Without prejudice to stipulations in collective
agreement or work rules, a worker shall be
entitled to sick leave up on presenting a valid
medical certificate issued by a duly recognized
medical facility.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d03 | split: dev | topic: dismissed | role: employer
- **Question:** A worker stole goods from my shop. Can I dismiss him immediately without notice?
- **Draft `gold_articles`:** 27
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 27: Termination of Contract of Employment without Prior Notice**
```text
1/ Unless otherwise determined by a collective
agreement, a contract of employment shall
be terminated without prior notice only on
the following grounds :
a) Unless the reason for being late is justified
by the collective agreement, work rule or
contract of employment, being late for duty
eight times in six months period while
being warned in writing of such a problem;
b) Absence from duty for a total five days in
six months period while being warned in
writing of such a problem; and where the
absence cannot be classified in any of the
leaves provided under the Proclamation;
c) Deceitful or fraudulent conduct in carrying
out his duties;
d) Misappropriation of the property or fund of
the employer with intent to procure for
himself or to a third person unlawful
enrichment;
e) Performance result of a worker,
despite his potential, is persistently below
the qualities and quantities stipulated in
the collective agreement or determined by
the agreement of the parties;
f) Being responsible for brawls or quarrels
at work, having regard to the gravity of
the case;
g) Conviction for an offence where such
conviction renders him incompatible for
the post which he holds;
h) Being responsible for causing damage
intentionally or through gross negligence to any
property of the employer or to another property
which is directly connected with the work of the
Undertaking;
i) Commission of any of the prohibited acts
under Article 14 (2) of this Proclamation;
j) Absence from work due to a court
sentence passed against the worker for
more than thrity days;
k) Commission of other violations stipulated
in a collective agreement as grounds for
terminating contract of employment
without notice.
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.
3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.
4/ The grounds for suspension of a worker from
duty before terminating the contract of
employment of the worker in accordance
with this Article may be determined by
collective agreement; provided, however, that
the duration of such suspension shall not
exceed 30 working days.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d05 | split: dev | topic: dismissed | role: worker
- **Question:** My company says it is reducing staff and I am on the list. What are my rights?
- **Draft `gold_articles`:** 29;40
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 29: Reduction of Workforce**
```text
1/ In this Proclamation “reduction of workforce”
means termination of workforce of an undertaking
for any of the reasons provided for by Article 28
(3) of this Proclamation affecting a number of
workers representing at least ten percent of the
number of workers employed or, in the case where
the number of workers employed in an
undertaking is between twenty and fifty,
termination of at least five employees over a
continuous period of not less than ten days.
2/ The expression “number of workers” referred
to in Sub-Article (1) of this Article means
the average number of the workers
employed by an employer concerned within
the twelve months preceding the date when
the employer took measures of reduction of
workers.
3/ Whenever a reduction of workforce takes
place in accordance with Article 28 (3) of this
Proclamation, the employer shall conduct
consultation with a Trade Union or workers’
representatives in order to retain workers
having skills and higher rate of productivity
in their posts. In case of comparable skill and
rate of productivity, the workers to be
affected first by the reduction shall be in the
following order:
a) Those having the shortest length of service
in the Undertaking;
b) Those having fewer dependents;
c) The redduction shall affected first workers
except those that are listed under (d) up to
(e) of this Sub-Article;
d) Those employees with disability;
e) Those who sustained employment injury
in the Undertaking;
f) Workers’ representatives; and
g) Expectant mothers and mothers within
four months post-natal.
```

**Article 40: Amount of Severance Pay**
```text
1/ The severance pay referred to in Article 39 of
this Proclamation shall:
2/ Be thirty times the average daily wages of the
last week of service for the first year of
service; and for the service of less than one
year, be calculated in proportion to the period
of service.
3/ In the case of a worker who has served for
more than a year, payment shall be increased
by one-third of the amount referred to in Sub-
Article (1) of this Article for every additional
year of service; provided, however, that the
total amount shall not exceed twelve months’
wage of the worker.
4/ Where a contract of employment is terminated
in accordance with Article 24(4) and 29 of
this Proclamation, the worker shall be paid, in
addition to payments under Sub-Article (1)
and (2) of this Article, an amount equal to
the worker’s average daily wage of the last
week of service multiplied by 60.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d06 | split: dev | topic: dismissed | role: worker
- **Question:** I was dismissed and the company offered me severance pay. How is it calculated?
- **Draft `gold_articles`:** 39;40
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 39: General**
```text
1/ A worker who has completed his probation period
and who is not eligible for pension shall have
the right to receive severance pay from the
employer where:
a) His contract of employment is terminated
because of permanent cessation of
operation of the Undertaking due to
bankruptcy or for any other cause;
b) His contract of employment is terminated
by the initiation of the employer in
violation of the law;
c) He is reduced as per the conditions
prescribed under this Proclamation;
d) Where the worker resigned due to sexual
harassment or sexual violence by the
employer or managerial employee; or
where such act was committed by a co-
worker and the incident was reported to
the employer but the latter failed to take
appropriate measure in due time;
e) He has terminated his contract of
employment because of the employer’s
maltreatment affecting his human
dignity or morale or constituting a
criminal offence under the Criminal Code;
f) He has resigned due to failure of the
employer to take measures despite being
informed of a threat to his safety or
health;
g) His contract of employment is terminated
because of his partial or total disability as
certified by medical board;
h) Where he has given service to the employer
for a minimum of five years’ service and his
contract of employment is terminated
because of sickness or death or his contract
of employment is terminated on his own
initiative provided that he has no contractual
obligation relating to training to render
service to the employer;
i) His contract of employment is terminated
on his own initiative because of
HIV/AIDS.
2/ Where a worker dies before receiving
severance pay, it shall be paid to his
dependents’ referred to in Article 110(2)
of this Proclamation.
3/ The allocation of severance pay to dependents
of the deceased shall be effected in the same
manner as in Article 110 of this
Proclamation.
```

**Article 40: Amount of Severance Pay**
```text
1/ The severance pay referred to in Article 39 of
this Proclamation shall:
2/ Be thirty times the average daily wages of the
last week of service for the first year of
service; and for the service of less than one
year, be calculated in proportion to the period
of service.
3/ In the case of a worker who has served for
more than a year, payment shall be increased
by one-third of the amount referred to in Sub-
Article (1) of this Article for every additional
year of service; provided, however, that the
total amount shall not exceed twelve months’
wage of the worker.
4/ Where a contract of employment is terminated
in accordance with Article 24(4) and 29 of
this Proclamation, the worker shall be paid, in
addition to payments under Sub-Article (1)
and (2) of this Article, an amount equal to
the worker’s average daily wage of the last
week of service multiplied by 60.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d07 | split: dev | topic: dismissed | role: worker
- **Question:** My employer wants me to sign an agreement ending my job. Can I refuse?
- **Draft `gold_articles`:** 25
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 25: Termination of Contract of Employment by Agreement**
```text
1/ the parties may terminate their contract of
employment by agreement; provided,
however, that waiver by the worker of
any of his right under the law shall have
no legal effect.
2/ termination of employment by agreement
shall be effective and binding on the
worker only where it is made in writing.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## d08 | split: dev | topic: dismissed | role: employer
- **Question:** I want to terminate an employee whose performance is poor. What procedure must I follow?
- **Draft `gold_articles`:** 28;34;35
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 28: Termination of contract of Employment with Prior Notice**
```text
1/ The following grounds relating to the loss of
capacity of, and situations affecting, the
worker shall constitute good cause for
terminating a contract of employment with
prior notice:
a) The worker's manifest loss of capacity to
perform the work to which he has been
assigned; and his lack of skill to continue
his work as a result of his refusal or
inability to make use of an opportunity of
training arranged by the employer to
upgrade his skill or after having been
trained, his inability to acquire the
necessary skill;
b) The worker is, for reasons of health or
disability, permanently unable to carry
out his obligation under the contract
of employment;
c) The worker's unwillingness to move to a
locality where the undertaking relocates;
d) The post of the worker is cancelled for good
cause and the worker cannot be transferred
to another job position.
2/ Any loss of capacity of work referred to in Sub-
Article (1) (a) of this Article shall, unless
otherwise provided by a collective
agreement, be verified by a periodical job
performance evaluation.
3/ The following grounds attributable to the
organizational or operational requirements
of an undertaking shall constitute good
causes for the termination of a contract of
employment with prior notice:
a) Any event which entails direct and
permanent cessation of the worker's
activities in part or in whole resulting in
the necessity of a terminating a contract of
employment;
b) Without prejudice to the provisions of
Article 18 (5) and (6) demand fall for the
products or services of the employer
resulting in the reduction of the volume
of the work or profit of the undertaking
and thereby requiring termination of a
contract of employment;
c) A decision to alter work methods or introduce
new technology with a view to raise
productivity resulting in termination of a
contract of employment.
4/ Where the cancellation of a job position affects
a workforce in accordance with Article 29 (1)
of this Proclamation, the termination shall
be undertaken in compliance with the
requirements laid down in accordace with
Article 29 (3).
```

**Article 34: Procedure for Giving Notice**
```text
1/ Notice of termination required under the
provisions of this Proclamation shall be in
writing. The notice shall specify the reasons
for the termination of the contract and the
date on which the termination shall take
effect.
2/ Notice of termination by the employer shall
be delivered to the worker in person. Where it
is not possible to find the worker or he
refuses to receive the notice, it shall be
affixed on the notice board in the work place
of the worker for 10 consecutive days.
3/ Notice of termination by the worker shall be
handed over to the employer or its
representative or delivered to its registry
office.
4/ Notice of termination issued to a worker by
an employer during the time in which the
contract of employment is suspended as per
Article 17 of this Proclamation shall be null
and void.
```

**Article 35: Period of Notice**
```text
1/ The period of notice given by the employer
shall be as follows:
a) One month, in the case of a worker who
has completed his probation and has a
period of service not exceeding one year;
b) Two months, in the case of a worker who
has a period of service above one year and
not exceeding nine years;
c) Three months, in the case of a worker
who has a period of service of more than
nine years;
d) Two months, in the case of a worker
who has completed his probation and
whose contract of employment is to be
terminated due to reduction of work force.
2/ Notwithstanding the provisions of sub-article
(1) of this Article, the period of notice for a
contract of employment for a definite period
or piece work shall be as agreed upon by the
parties to the contract.
3/ The period of notice fixed in this
Proclamation shall run from the first working
day following the date on which notice is
dully given.
4/ The obligations of the parties arising from the
contract of employment shall remain intact
during the period of notice.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## scn_02 | split: dev | topic: dismissed | role: worker
- **Question:** My employer dismissed me without notice after 2 years. What are my rights and deadlines?
- **Draft `gold_articles`:** 27;35;36;163
- **Draft `gold_deadline_articles`:** 36;163
- **Current `applies`:** yes
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 27: Termination of Contract of Employment without Prior Notice**
```text
1/ Unless otherwise determined by a collective
agreement, a contract of employment shall
be terminated without prior notice only on
the following grounds :
a) Unless the reason for being late is justified
by the collective agreement, work rule or
contract of employment, being late for duty
eight times in six months period while
being warned in writing of such a problem;
b) Absence from duty for a total five days in
six months period while being warned in
writing of such a problem; and where the
absence cannot be classified in any of the
leaves provided under the Proclamation;
c) Deceitful or fraudulent conduct in carrying
out his duties;
d) Misappropriation of the property or fund of
the employer with intent to procure for
himself or to a third person unlawful
enrichment;
e) Performance result of a worker,
despite his potential, is persistently below
the qualities and quantities stipulated in
the collective agreement or determined by
the agreement of the parties;
f) Being responsible for brawls or quarrels
at work, having regard to the gravity of
the case;
g) Conviction for an offence where such
conviction renders him incompatible for
the post which he holds;
h) Being responsible for causing damage
intentionally or through gross negligence to any
property of the employer or to another property
which is directly connected with the work of the
Undertaking;
i) Commission of any of the prohibited acts
under Article 14 (2) of this Proclamation;
j) Absence from work due to a court
sentence passed against the worker for
more than thrity days;
k) Commission of other violations stipulated
in a collective agreement as grounds for
terminating contract of employment
without notice.
2/ Where an employer terminates a contract of
employment in accordance with this Article, he
shall give written statement specifying the
reasons for and the date of termination.
3/ The right of an employer to terminate contract
of employment in accordance with this
Article, shall lapse after thrity working days
from the date the employer knew the
existence of a ground for the termination.
4/ The grounds for suspension of a worker from
duty before terminating the contract of
employment of the worker in accordance
with this Article may be determined by
collective agreement; provided, however, that
the duration of such suspension shall not
exceed 30 working days.
```

**Article 35: Period of Notice**
```text
1/ The period of notice given by the employer
shall be as follows:
a) One month, in the case of a worker who
has completed his probation and has a
period of service not exceeding one year;
b) Two months, in the case of a worker who
has a period of service above one year and
not exceeding nine years;
c) Three months, in the case of a worker
who has a period of service of more than
nine years;
d) Two months, in the case of a worker
who has completed his probation and
whose contract of employment is to be
terminated due to reduction of work force.
2/ Notwithstanding the provisions of sub-article
(1) of this Article, the period of notice for a
contract of employment for a definite period
or piece work shall be as agreed upon by the
parties to the contract.
3/ The period of notice fixed in this
Proclamation shall run from the first working
day following the date on which notice is
dully given.
4/ The obligations of the parties arising from the
contract of employment shall remain intact
during the period of notice.
```

**Article 36: Period of Payment**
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

**Article 163: Period of Limitation**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
5/ The relevant law shall be applicable to the
period of limitation which is not covered
under this Proclamation.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## i01 | split: dev | topic: injury | role: worker
- **Question:** I was injured at work and need treatment. Who pays the medical costs?
- **Draft `gold_articles`:** 105
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 105: Types of medical services**
```text
Where a worker sustains employment injury,
the employer shall cover the following medical
service expenses:
1/ General and specialized medical and surgical
care;
2/ Hospital and pharmaceutical care;
3/ Any necessary prosthetic or orthopedic
appliances.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## l01 | split: dev | topic: leave | role: worker
- **Question:** I have worked for eight months. Can I take annual leave?
- **Draft `gold_articles`:** 76;77
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 76: General**
```text
1/ An agreement by a worker to waive in any
manner his right to annual leave shall be null
and void.
2/ Unless otherwise provided in this
Proclamation, it is prohibited to pay wages in
lieu of the annual leave.
```

**Article 77: Amount of Annual Leave**
```text
1/ A worker pursuant to this Article shall be
entitled to uninterrupted annual leave with
pay. Such leave shall in no case be less than:
a) Sixteen (16) working days for the first year
of service;
b) Sixteen (16) working days plus one
working day for every additional two
years’ service.
2/ The wage a worker receives during his annual
leave shall be equal to what he would have
received if he had continued to work.
3/ For purpose of determining the qualifying
period of service required for the entitlement
of an annual leave, 26 days of service in an
undertaking shall be deemed to be equivalent
to one month of employment.
4/ A worker whose contract of employment is
terminated pursuant to this Proclamation shall
be entitled to his pay for the leave he has not
taken.
5/ Where the length of service of a worker is
below one year, the worker shall be entitled
to an annual leave proportional to the length
of his service.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## l03 | split: dev | topic: leave | role: employer
- **Question:** Can I refuse a worker's annual leave request during our busy season?
- **Draft `gold_articles`:** 78
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 78: Granting of Leave**
```text
1/ A worker shall be granted his first annual
leave after one year of service and his next
and sub sequent annual leave in the course of
each calendar year.
2/ An employer shall grant a worker his leave in
accordance with a leave schedule in the
course of the calendar year in which it
becomes due.
3/ The leave schedule referred to in Sub-Article
(2) of this Article shall be drowned up by the
employer with due regard as far as possible
to:
a) the interest of the worker; and
b) the need for maintaining the normal
operation of the undertaking.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## l04 | split: dev | topic: leave | role: worker
- **Question:** My father died. Can I get leave from work?
- **Draft `gold_articles`:** 81
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 81: Leave for family events**
```text
1/ A worker shall been titled to leave with pay
for three working days where;
a) He concludes marriage; or
b) His spouse, descendants, ascendants,
brother, sister, uncle, aunt relative whether
by consanguinity or affinity dies entitled 3
working days leave with pay.
2/ A male employee shall be entitled to three
consecutive days paternity leave with full pay
3/ A worker shall be entitled to leave without
pay for up to five consecutive days in the
case of exceptional and serious events.
However, such leave may be granted only
twice in a budget year.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## l05 | split: dev | topic: leave | role: worker
- **Question:** I was sick for three weeks and my employer cut my pay. What does the law say about sick leave?
- **Draft `gold_articles`:** 85;86
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 85: Duration of Leave**
```text
1/ Where a worker, after having completed his
probation, is rendered incapable of working
due to sickness other than employment
injury, he shall be entitled to a sick leave.
2/ The leave referred to in Sub-Article (1) of this
Article shall, in no case, be more than six
months counted consecutively or separately in
the course of any twelve months’ period
starting from the first day of his sickness.
3/ Where a worker absents himself from work due
to sickness, he shall, except where the
employer is in a position to be aware of the
sickness or it is impractical, notify the
employer on the day following his absence.
4/ Without prejudice to stipulations in collective
agreement or work rules, a worker shall be
entitled to sick leave up on presenting a valid
medical certificate issued by a duly recognized
medical facility.
```

**Article 86: Payment**
```text
The period of sick leave provided for in Article 85
shall be granted to a worker in the following
manner:
1/ For the first one month, with payment of
100% of his wages;
2/ For the next two months, with payment of 50%
of his wage;
3/ For the next three months, without pay.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## o01 | split: dev | topic: overtime | role: worker
- **Question:** I work ten hours every day. What is the maximum working time allowed?
- **Draft `gold_articles`:** 61
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 61: Maximum Daily or weekly Hours of Work**
```text
1/ In this proclamation, “normal hours of work”
means the time during which a worker
actually performs work or avails himself for
work in accordance with law, collective
agreement or work rules.
2/ Normal hours of work shall not exceed 8 hours a
day or 48 hours a week.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## o02 | split: dev | topic: overtime | role: worker
- **Question:** I worked at night and also on a Sunday. What overtime rate should I get?
- **Draft `gold_articles`:** 68
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 68: Overtime Payment**
```text
1/ In addition to his normal wage, a worker who
works over-time shall be entitled at least on
the following rate of payments:
a) In the case of work done between 6:00
a.m. in the morning and l0:00 p.m. in the
evening, at the rate of 1.5 multiplied by
the ordinary hourly rate;
b) In the case of night time work between 10
p.m. in the evening and 6 a.m. in the
morning, at the rate of 1.75 (one and three
fourth) multiplied by the ordinary hourly
rate;
c) In the case of work done on weekly rest
day, at the rate of 2 multiplied by the
ordinary hourly rate;
d) In the case of work done on a public
holiday, at the rate of 2.5 multiplied by
the ordinary hourly rate.
2/ Payment for over-time work shall be effected on
the day fixed for payment of wage and together
with wage.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## o03 | split: dev | topic: overtime | role: employer
- **Question:** Can I make workers work overtime when there is a rush order?
- **Draft `gold_articles`:** 66;67
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 66: General**
```text
1/ Work done in excess of the normal daily
hours of work fixed in accordance with the
provisions of this Proclamation shall be
deemed to be overtime.
2/ Work done within the limits referred to in
Articles 61, 63 and 64 of this Proclamation
shall not be deemed to be overtime.
3/ Overtime shall be worked only in cases
expressly provided for under Article 67 and
on the express instructions of the employer.
4/ The instructions given under Sub-Article (3)
of this Article and the actual overtime
worked by each worker shall be recorded
by the employer.
```

**Article 67: Circumstances in which Overtime Work is Permissible**
```text
1/ A worker may not be compelled to work
overtime, however, overtime may be
worked whenever the employer cannot be
expected to resort to other measures and
only where there is:
a) Accident, actual or eminent;
b) Force-majeure;
c) Urgent work;
d) Substitution of absent workers assigned on
work that runs continuously without
interruption.
2/ Notwithstanding the provisions of Sub-
Article (1) of this Article, overtime work
shall not exceed four hours in a day and
twelve hours in a week.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## o05 | split: dev | topic: overtime | role: worker
- **Question:** I work six days a week in a shop without a rest day. What does the law say about weekly rest?
- **Draft `gold_articles`:** 69
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 69: General**
```text
1/ A worker shall be entitled to a weekly rest
period covering not less than twenty-four
non-interrupted hours in the course of each
period of seven days.
2/ Unless otherwise determined by a collective
agreement or work rule, the weekly rest day
shall, whenever possible:
a) Fall on a Sunday;
b) Be granted simultaneously to all of the
workers of the undertaking.
3/ The weekly rest period shall be calculated as
to include the period from 6 a.m. to the next 6
a.m.
4/ Notwithstanding the provisions of Sub-
Article(1) of this Article, where the nature of
his task did not enable the worker to make
use of his weekly rest day, the employer shall
grant 4 working days of rest in a month.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## p01 | split: dev | topic: pregnancy_maternity | role: worker
- **Question:** I am pregnant and my job involves heavy lifting. Can I be moved to lighter work?
- **Draft `gold_articles`:** 87
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 87: General**
```text
1/ Women shall not be discriminated against in
all respects on the basis of their sex.
2/ Without prejudice to the generality of Sub-
Article (1) of this Article, priority shall be
given to women if they get equal result with
men when competing for employment,
promotion or any other benefit.
3/ It is prohibited to assign women on works
that may be listed by the Ministry to be
particularly dangerous to women or
hazardous to their health.
4/ No pregnant woman shall be assigned to
night work between 10 p.m. and 6 a.m. or be
assigned on overtime work.
5/ She shall be transferred to another place of
work if her job is hazardous to her
health or to the fetus as ascertained by a
physician.
6/ An employer shall not terminate the contract
of employment of women during her
pregnancy and until four months after her
confinement.
7/ Notwithstanding the provisions of Sub-
Article (6) of this Article, contract of
employment may be terminated for reasons
stipulated under Article 27 (b-k) and
Article 29 (3) but not related pregnancy and
delivery.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## p03 | split: dev | topic: pregnancy_maternity | role: employer
- **Question:** One of my employees told me she is pregnant. Can I dismiss her?
- **Draft `gold_articles`:** 87
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 87: General**
```text
1/ Women shall not be discriminated against in
all respects on the basis of their sex.
2/ Without prejudice to the generality of Sub-
Article (1) of this Article, priority shall be
given to women if they get equal result with
men when competing for employment,
promotion or any other benefit.
3/ It is prohibited to assign women on works
that may be listed by the Ministry to be
particularly dangerous to women or
hazardous to their health.
4/ No pregnant woman shall be assigned to
night work between 10 p.m. and 6 a.m. or be
assigned on overtime work.
5/ She shall be transferred to another place of
work if her job is hazardous to her
health or to the fetus as ascertained by a
physician.
6/ An employer shall not terminate the contract
of employment of women during her
pregnancy and until four months after her
confinement.
7/ Notwithstanding the provisions of Sub-
Article (6) of this Article, contract of
employment may be terminated for reasons
stipulated under Article 27 (b-k) and
Article 29 (3) but not related pregnancy and
delivery.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## scn_03 | split: dev | topic: pregnancy_maternity | role: worker
- **Question:** I am pregnant. How much maternity leave do I get and can I be fired for pregnancy?
- **Draft `gold_articles`:** 26;87;88
- **Draft `gold_deadline_articles`:** 88
- **Current `applies`:** yes
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 26: General**
```text
1/ A contract of employment may only be
terminated where there are grounds attributed
to the worker’s conduct or with objective
circumstances a rising from his ability to do
his work or the organizational or operational
requirements of the undertaking.
2/ The following shall not be deemed to
constitute legitimate grounds for the
termination of a contract of employment:
a) Member ship of the worker in a trade
union or his participation in its lawful
activities;
b) Seeking or holding office as workers’
representative;
c) Submission of grievance by the worker
against the employer or his participation
in judicial or other proceedings;
d) The worker’s Nation, Sex, Religion,
Political outlook, Marital status, Race,
Color, Family responsibility, Pregnancy
Disablement or Social status.
```

**Article 87: General**
```text
1/ Women shall not be discriminated against in
all respects on the basis of their sex.
2/ Without prejudice to the generality of Sub-
Article (1) of this Article, priority shall be
given to women if they get equal result with
men when competing for employment,
promotion or any other benefit.
3/ It is prohibited to assign women on works
that may be listed by the Ministry to be
particularly dangerous to women or
hazardous to their health.
4/ No pregnant woman shall be assigned to
night work between 10 p.m. and 6 a.m. or be
assigned on overtime work.
5/ She shall be transferred to another place of
work if her job is hazardous to her
health or to the fetus as ascertained by a
physician.
6/ An employer shall not terminate the contract
of employment of women during her
pregnancy and until four months after her
confinement.
7/ Notwithstanding the provisions of Sub-
Article (6) of this Article, contract of
employment may be terminated for reasons
stipulated under Article 27 (b-k) and
Article 29 (3) but not related pregnancy and
delivery.
```

**Article 88: Maternity Leave**
```text
1/ An employer shall grant leave to a pregnant
worker with pay, for medical examination
connected with her pregnancy, provided,
however, that she may be required to
present a medical certificate of her examination.
2/ A pregnant worker shall, upon the
recommendation of a physician, be entitled to
a leave with pay.
3/ A pregnant worker shall be granted a period of
30 consecutive days of leave with pay of
pre-natal leave and a period of 90 consecutive
days of leave post- natal.
4/ Where a pregnant worker does not deliver
within the 30 working days of her pre-natal
leave, she is entitled to an additional
leave until her confinement in accordance
with Sub-Article (2) of this Article. However,
if birth takes place before the expiry of the
pre-natal leave, the 90 working days of post-
natal leave shall commence.
5/ on any pregnant worker certified her giving up
preganancy by physician shall not be
implemented Article 86 provision of leave
with out pay.
5
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## r01 | split: dev | topic: resigning | role: worker
- **Question:** I got a better job. How much notice must I give before resigning?
- **Draft `gold_articles`:** 31;34;35
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 31: Termination of Contract of Employment with Prior Notice**
```text
Without prejudice to Article 32 of this
Proclamation, any worker who has completed his
probation period may, by giving thirty days
prior notice to the employer, terminate his
contract of employment.
```

**Article 34: Procedure for Giving Notice**
```text
1/ Notice of termination required under the
provisions of this Proclamation shall be in
writing. The notice shall specify the reasons
for the termination of the contract and the
date on which the termination shall take
effect.
2/ Notice of termination by the employer shall
be delivered to the worker in person. Where it
is not possible to find the worker or he
refuses to receive the notice, it shall be
affixed on the notice board in the work place
of the worker for 10 consecutive days.
3/ Notice of termination by the worker shall be
handed over to the employer or its
representative or delivered to its registry
office.
4/ Notice of termination issued to a worker by
an employer during the time in which the
contract of employment is suspended as per
Article 17 of this Proclamation shall be null
and void.
```

**Article 35: Period of Notice**
```text
1/ The period of notice given by the employer
shall be as follows:
a) One month, in the case of a worker who
has completed his probation and has a
period of service not exceeding one year;
b) Two months, in the case of a worker who
has a period of service above one year and
not exceeding nine years;
c) Three months, in the case of a worker
who has a period of service of more than
nine years;
d) Two months, in the case of a worker
who has completed his probation and
whose contract of employment is to be
terminated due to reduction of work force.
2/ Notwithstanding the provisions of sub-article
(1) of this Article, the period of notice for a
contract of employment for a definite period
or piece work shall be as agreed upon by the
parties to the contract.
3/ The period of notice fixed in this
Proclamation shall run from the first working
day following the date on which notice is
dully given.
4/ The obligations of the parties arising from the
contract of employment shall remain intact
during the period of notice.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## r02 | split: dev | topic: resigning | role: worker
- **Question:** My employer has not paid me for months. Can I quit without giving notice?
- **Draft `gold_articles`:** 32
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 32: Termination of Contract of Employment without prior notice**
```text
1/ The following shall be good causes to
terminate a contract of employment without
prior notice:
a) Where the employer has committed any act
contrary to human dignity and morals or
other acts punishable under the Criminal
Law against the worker;
b) Where the workers has been a victim of
sexual harassment or sexual violence by
the employer or a managerial employee;
c) In the case of imminent danger threatening
the worker’s safety or health, where the
employer, having been made aware of such
danger, failed to act within the time limit
in accordance with the early warning given
by the competent authority or appropriate
trade union or the worker himself to avert
the danger;
d) Where the employer has repeatedly failed
to fulfill his basic obligations towards the
worker as prescribed under this
Proclamation, collective agreement, work
rules or other relevant laws.
2/ Where a worker terminates his contract of
employment for reasons referred to under
sub-article (1) of this Article, he shall inform
the employer in writing the reasons for
termination and the date on which the
termination is to take effect.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## r04 | split: dev | topic: resigning | role: worker
- **Question:** I am on probation. Can I leave or be dismissed without notice during this period?
- **Draft `gold_articles`:** 11
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 11: Probation Period**
```text
1/ A worker may be employed for a probation
period for the purpose of testing his
suitability to a job position in which he is
anticipated to hold.
2/ A worker re-employed by the same employer
for the same job shall not be subject to
probation.
3/ When the parties agree to have a probation
period, the agreement shall be made in
writing; in such a case, the probation period
shall not exceed 60 working days beginning
from the first date of employment.
4/ Unless the law or work rules or collective
agreement provides otherwise, the
probationary worker shall have the same right
and obligation that a worker who has
completed his probation period possesses.
5/ If the worker, during his probation, proves to
be unfit for the post, the employer can
terminate the contract of employment without
notice and without being obliged for
severance payment or compensation.
6/ A worker on probation may terminate his
contract of employment without notice as well.
7/ If a worker continues to work after the
expiry of the probation period, a contract of
employment for the intended period or type
of work shall be deemed to have been
concluded from the beginning of the
probation period.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s01 | split: dev | topic: scope | role: worker
- **Question:** I am a department head who can hire and fire staff. Do I get overtime pay under the labour law?
- **Draft `gold_articles`:** 3;2
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** no
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

**Article 2: Definitions**
```text
In this Proclamation unless the context provides
otherwise:
1/ “Employer” means a person or an undertaking
who employs one or more natural persons in
accordance with Article 4 of this
Proclamation.
2/ “Undertaking” means any entity established under
a united management for the purpose of carrying
on any commercial, industrial, agricultural,
construction or any other lawful activity.
Any branch carrying on the activities of an
undertaking which is designated separately and
which enjoys operational or organizational
autonomy shall be deemed to be a separate
undertaking.
3/ “Worker” means a person who has an
employment relationship with an employer in
accordance with Article 4 this Proclamation.
4/ "Ministry" or “Minister” means the Ministry
or Minister of Labour and Social Affairs
respectively.
5/ “Appropriate authority” means, a Regional
state organ vested with the power of
implementing labour laws.
6/ “Work rules” means internal rules which govern,
subject to the provisions of this Proclamation
and other relevant laws, working hours, rest
period, payment of wages and methods of
measuring work done, maintenance of safety
and prevention of accidents, disciplinary
measures and their enforcement as well as other
conditions of work.
7/ “Condition of work” means the entire field of
labour relations between workers and
employers including hours of work, wage,
leave, payments due to dismissal, workers
health and safety, compensation to victims
of employment injury, dismissal because of
redundancy, grievance procedure and any
other similar matters.
8/ “Regional state” means any State referred to
in Article 47 (1) of the Constitution of Federal
Democratic Republic of Ethiopia, and
includes the Addis Ababa and Dire Dawa city
administrations.
9/ “Social dialogue” means a process of
information exchange, dialogue or negotiation
of bilateral or tripartite nature between
employer and employees or involving the
Government on economic and social issues of
mutual interests towards arriving at common
understanding.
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
11/ “Sexual harassment” means to persuade or
convince another through utterances, signs
or any other manner, to submit for sexual
favor without his/her consent.
12/ “Sexual violence” means sexual harassment
accompanied by force or an attempt thereof.
13/ “private employment agency” (herein after
“Agency “) means any legally licensed
person, to provide one or two of the
following local Employment services
without charging directly or indirectly any
fee from the worker:
a) Local employment exchange service without
being a party to an employment relation; or
b) Deploying of employees under its authority
to the service of a service user enterprise, by
entering into contract of employments with
such employees; or combines both services.
14/ “ License” means a certificate to be issued by a
competent organ certifying that the entity is
qualified to engage in private employment
exchange service.
15/ “Discrimination” any distinction, exclusion
or preference made on the basis of nation,
race, color, sex, religion, political opinion,
national extraction, social origin, HIV/AIDS
status, disablement and others which has the
effect of nullifying or impairing equality of
opportunity or treatment in employment or
occupation.
16/ “emplyment of private service” means an
employment of a non profite careening,
cleaning guardianship,gardening, driving and
other related services for the employer and
his family consumption.
17/ “commercial traveler and Representatives”
shall have the meaning prescribed under
commercial code.
18/ “Person” means any natural or juridical
person.
19/ Provisions of this Proclamation set out in the
masculine gender shall also apply to the feminine
gender.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s02 | split: dev | topic: scope | role: worker
- **Question:** I am a police officer. Can I use the labour proclamation to claim unpaid allowances?
- **Draft `gold_articles`:** 3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** no
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s04 | split: dev | topic: scope | role: worker
- **Question:** I do deliveries for a shop at my own responsibility and get paid per delivery. Does the labour law give me annual leave?
- **Draft `gold_articles`:** 3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** no
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s05 | split: dev | topic: scope | role: worker
- **Question:** I work as a cook in a family's home. Does the labour law protect me if they dismiss me?
- **Draft `gold_articles`:** 3;2
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** unclear
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

**Article 2: Definitions**
```text
In this Proclamation unless the context provides
otherwise:
1/ “Employer” means a person or an undertaking
who employs one or more natural persons in
accordance with Article 4 of this
Proclamation.
2/ “Undertaking” means any entity established under
a united management for the purpose of carrying
on any commercial, industrial, agricultural,
construction or any other lawful activity.
Any branch carrying on the activities of an
undertaking which is designated separately and
which enjoys operational or organizational
autonomy shall be deemed to be a separate
undertaking.
3/ “Worker” means a person who has an
employment relationship with an employer in
accordance with Article 4 this Proclamation.
4/ "Ministry" or “Minister” means the Ministry
or Minister of Labour and Social Affairs
respectively.
5/ “Appropriate authority” means, a Regional
state organ vested with the power of
implementing labour laws.
6/ “Work rules” means internal rules which govern,
subject to the provisions of this Proclamation
and other relevant laws, working hours, rest
period, payment of wages and methods of
measuring work done, maintenance of safety
and prevention of accidents, disciplinary
measures and their enforcement as well as other
conditions of work.
7/ “Condition of work” means the entire field of
labour relations between workers and
employers including hours of work, wage,
leave, payments due to dismissal, workers
health and safety, compensation to victims
of employment injury, dismissal because of
redundancy, grievance procedure and any
other similar matters.
8/ “Regional state” means any State referred to
in Article 47 (1) of the Constitution of Federal
Democratic Republic of Ethiopia, and
includes the Addis Ababa and Dire Dawa city
administrations.
9/ “Social dialogue” means a process of
information exchange, dialogue or negotiation
of bilateral or tripartite nature between
employer and employees or involving the
Government on economic and social issues of
mutual interests towards arriving at common
understanding.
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
11/ “Sexual harassment” means to persuade or
convince another through utterances, signs
or any other manner, to submit for sexual
favor without his/her consent.
12/ “Sexual violence” means sexual harassment
accompanied by force or an attempt thereof.
13/ “private employment agency” (herein after
“Agency “) means any legally licensed
person, to provide one or two of the
following local Employment services
without charging directly or indirectly any
fee from the worker:
a) Local employment exchange service without
being a party to an employment relation; or
b) Deploying of employees under its authority
to the service of a service user enterprise, by
entering into contract of employments with
such employees; or combines both services.
14/ “ License” means a certificate to be issued by a
competent organ certifying that the entity is
qualified to engage in private employment
exchange service.
15/ “Discrimination” any distinction, exclusion
or preference made on the basis of nation,
race, color, sex, religion, political opinion,
national extraction, social origin, HIV/AIDS
status, disablement and others which has the
effect of nullifying or impairing equality of
opportunity or treatment in employment or
occupation.
16/ “emplyment of private service” means an
employment of a non profite careening,
cleaning guardianship,gardening, driving and
other related services for the employer and
his family consumption.
17/ “commercial traveler and Representatives”
shall have the meaning prescribed under
commercial code.
18/ “Person” means any natural or juridical
person.
19/ Provisions of this Proclamation set out in the
masculine gender shall also apply to the feminine
gender.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s07 | split: dev | topic: scope | role: employer
- **Question:** I employ a driver for my family. Do I have to follow the labour proclamation on notice and severance?
- **Draft `gold_articles`:** 3;2
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** unclear
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

**Article 2: Definitions**
```text
In this Proclamation unless the context provides
otherwise:
1/ “Employer” means a person or an undertaking
who employs one or more natural persons in
accordance with Article 4 of this
Proclamation.
2/ “Undertaking” means any entity established under
a united management for the purpose of carrying
on any commercial, industrial, agricultural,
construction or any other lawful activity.
Any branch carrying on the activities of an
undertaking which is designated separately and
which enjoys operational or organizational
autonomy shall be deemed to be a separate
undertaking.
3/ “Worker” means a person who has an
employment relationship with an employer in
accordance with Article 4 this Proclamation.
4/ "Ministry" or “Minister” means the Ministry
or Minister of Labour and Social Affairs
respectively.
5/ “Appropriate authority” means, a Regional
state organ vested with the power of
implementing labour laws.
6/ “Work rules” means internal rules which govern,
subject to the provisions of this Proclamation
and other relevant laws, working hours, rest
period, payment of wages and methods of
measuring work done, maintenance of safety
and prevention of accidents, disciplinary
measures and their enforcement as well as other
conditions of work.
7/ “Condition of work” means the entire field of
labour relations between workers and
employers including hours of work, wage,
leave, payments due to dismissal, workers
health and safety, compensation to victims
of employment injury, dismissal because of
redundancy, grievance procedure and any
other similar matters.
8/ “Regional state” means any State referred to
in Article 47 (1) of the Constitution of Federal
Democratic Republic of Ethiopia, and
includes the Addis Ababa and Dire Dawa city
administrations.
9/ “Social dialogue” means a process of
information exchange, dialogue or negotiation
of bilateral or tripartite nature between
employer and employees or involving the
Government on economic and social issues of
mutual interests towards arriving at common
understanding.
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
11/ “Sexual harassment” means to persuade or
convince another through utterances, signs
or any other manner, to submit for sexual
favor without his/her consent.
12/ “Sexual violence” means sexual harassment
accompanied by force or an attempt thereof.
13/ “private employment agency” (herein after
“Agency “) means any legally licensed
person, to provide one or two of the
following local Employment services
without charging directly or indirectly any
fee from the worker:
a) Local employment exchange service without
being a party to an employment relation; or
b) Deploying of employees under its authority
to the service of a service user enterprise, by
entering into contract of employments with
such employees; or combines both services.
14/ “ License” means a certificate to be issued by a
competent organ certifying that the entity is
qualified to engage in private employment
exchange service.
15/ “Discrimination” any distinction, exclusion
or preference made on the basis of nation,
race, color, sex, religion, political opinion,
national extraction, social origin, HIV/AIDS
status, disablement and others which has the
effect of nullifying or impairing equality of
opportunity or treatment in employment or
occupation.
16/ “emplyment of private service” means an
employment of a non profite careening,
cleaning guardianship,gardening, driving and
other related services for the employer and
his family consumption.
17/ “commercial traveler and Representatives”
shall have the meaning prescribed under
commercial code.
18/ “Person” means any natural or juridical
person.
19/ Provisions of this Proclamation set out in the
masculine gender shall also apply to the feminine
gender.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## s08 | split: dev | topic: scope | role: worker
- **Question:** I am an Ethiopian employed by a foreign embassy. Does the labour proclamation govern my job?
- **Draft `gold_articles`:** 3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** unclear
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## scn_01 | split: dev | topic: scope | role: worker
- **Question:** Does Ethiopian labour law cover a housemaid?
- **Draft `gold_articles`:** 2;3
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** unclear
- **`label_source`:** drafted before evaluation

### Draft Gold Article Texts (from `articles.json`)

**Article 2: Definitions**
```text
In this Proclamation unless the context provides
otherwise:
1/ “Employer” means a person or an undertaking
who employs one or more natural persons in
accordance with Article 4 of this
Proclamation.
2/ “Undertaking” means any entity established under
a united management for the purpose of carrying
on any commercial, industrial, agricultural,
construction or any other lawful activity.
Any branch carrying on the activities of an
undertaking which is designated separately and
which enjoys operational or organizational
autonomy shall be deemed to be a separate
undertaking.
3/ “Worker” means a person who has an
employment relationship with an employer in
accordance with Article 4 this Proclamation.
4/ "Ministry" or “Minister” means the Ministry
or Minister of Labour and Social Affairs
respectively.
5/ “Appropriate authority” means, a Regional
state organ vested with the power of
implementing labour laws.
6/ “Work rules” means internal rules which govern,
subject to the provisions of this Proclamation
and other relevant laws, working hours, rest
period, payment of wages and methods of
measuring work done, maintenance of safety
and prevention of accidents, disciplinary
measures and their enforcement as well as other
conditions of work.
7/ “Condition of work” means the entire field of
labour relations between workers and
employers including hours of work, wage,
leave, payments due to dismissal, workers
health and safety, compensation to victims
of employment injury, dismissal because of
redundancy, grievance procedure and any
other similar matters.
8/ “Regional state” means any State referred to
in Article 47 (1) of the Constitution of Federal
Democratic Republic of Ethiopia, and
includes the Addis Ababa and Dire Dawa city
administrations.
9/ “Social dialogue” means a process of
information exchange, dialogue or negotiation
of bilateral or tripartite nature between
employer and employees or involving the
Government on economic and social issues of
mutual interests towards arriving at common
understanding.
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
11/ “Sexual harassment” means to persuade or
convince another through utterances, signs
or any other manner, to submit for sexual
favor without his/her consent.
12/ “Sexual violence” means sexual harassment
accompanied by force or an attempt thereof.
13/ “private employment agency” (herein after
“Agency “) means any legally licensed
person, to provide one or two of the
following local Employment services
without charging directly or indirectly any
fee from the worker:
a) Local employment exchange service without
being a party to an employment relation; or
b) Deploying of employees under its authority
to the service of a service user enterprise, by
entering into contract of employments with
such employees; or combines both services.
14/ “ License” means a certificate to be issued by a
competent organ certifying that the entity is
qualified to engage in private employment
exchange service.
15/ “Discrimination” any distinction, exclusion
or preference made on the basis of nation,
race, color, sex, religion, political opinion,
national extraction, social origin, HIV/AIDS
status, disablement and others which has the
effect of nullifying or impairing equality of
opportunity or treatment in employment or
occupation.
16/ “emplyment of private service” means an
employment of a non profite careening,
cleaning guardianship,gardening, driving and
other related services for the employer and
his family consumption.
17/ “commercial traveler and Representatives”
shall have the meaning prescribed under
commercial code.
18/ “Person” means any natural or juridical
person.
19/ Provisions of this Proclamation set out in the
masculine gender shall also apply to the feminine
gender.
```

**Article 3: Scope of Application**
```text
1/ Without prejudice to Sub-Article (2) of this
Article, this Proclamation shall be applicable
to employment relations based on a contract
of employment that exist between a worker
and an employer including recruitment
process.
2/ This Proclamation shall not, however, be
applicable to the following employment
relations:
a) contracts for the purpose of upbringing,
treatment, care or rehabilitation;
b) contracts for the purpose of educating
or training other than apprentice;
c) where the employee is a managerial
employee ;
d) contracts of personal service ;
e) contracts relating to persons such as
members of the Armed Force, members of
the Police Force, employees of state
administration, judges of courts of law,
prosecutors and others whose employment
relationship is governed by special laws;
f) Contracts relating to a person who performs
an act, for consideration, at his own business
or professional responsibility.
3/ Notwithstanding the provision of Sub-Article(1) of
this Article:
a) unless the Council of Ministers by regulation
decides, or an international agreement to
which Ethiopia is a signatory provides
otherwise, employment relations between
Ethiopian nationals and foreign diplomatic
missions or international organizations
operating with in the territory of Ethiopia shall
be governed by this Proclamation;
b) the Council of Ministers may, by Regulation,
determine the inapplicability of this Proclamation
to employment relations established by religious
or charitable organizations;
c) the Council of Ministers shall issue Regulation
governing conditions of work applicable to personal
services
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## w01 | split: dev | topic: unpaid_wages | role: worker
- **Question:** My employer has not paid my salary for two months. What can I claim?
- **Draft `gold_articles`:** 58;163
- **Draft `gold_deadline_articles`:** 163
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 58: Time of Payment**
```text
Wages shall be paid at such intervals as a
provided for by law or collective agreement or
work rule or contract of employment.
```

**Article 163: Period of Limitation**
```text
1/ Unless a specific time limit is provided in
this Proclamation or other relevant laws, an
action arising from an employment
relationship shall be barred after one year
from the date on which the right becomes
exercisable.
2/ Any claim by a worker to be reinstated shall
be barred after three months from the date of
termination of the contract of employment.
3/ Claim by a worker for payment of wage,
over time or any other payment shall be
barred after six months from the date it
becomes due.
4/ Any claim by a worker or employer for
any payment arising from termination of
employment contract shall be barred unless an
action is brought within six months from the
date of termination of the contract of
employment.
5/ The relevant law shall be applicable to the
period of limitation which is not covered
under this Proclamation.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## w02 | split: dev | topic: unpaid_wages | role: worker
- **Question:** My employer deducted a large part of my salary without telling me why. Is that legal?
- **Draft `gold_articles`:** 59
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 59: Deduction from Wages**
```text
1/ The employer shall not deduct from, attach or
set off the wages of the worker except
where it is provided otherwise by law
or collective agreement or work rules or in
accordance with a court order or a written
agreement of the worker concerned.
2/ Unless the worker expresses his consent in
writing, the amount that may be deducted at
any one time, from the worker's wage shall in
no case exceed one-third of his monthly
wage.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## w04 | split: dev | topic: unpaid_wages | role: employer
- **Question:** Can I pay my workers partly in goods instead of money?
- **Draft `gold_articles`:** 55
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 55: General**
```text
1/ Wages shall be paid in cash, provided, however,
that where the employer and workers agree, it
may be paid in kind. Wages paid in kind may
not exceed the market value in the area of the
payment in kind and in no case may exceed
30% of the wages paid in cash.
2/ A Regulation of the Council of Ministers shall
determine the powers and responsibilities of a
Wage Board which shall comprise
representatives of the Government,
employees and trade unions together with
other stakeholders that will periodically
revise minimum wages based on studies
which take into account the country’s
economic development, labour market and
other considerations.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---

## w05 | split: dev | topic: unpaid_wages | role: worker
- **Question:** My employer stopped work for a week because a machine broke down and paid nothing. Do I get paid for that week?
- **Draft `gold_articles`:** 54
- **Draft `gold_deadline_articles`:** None
- **Current `applies`:** yes
- **`label_source`:** assistant-drafted from article titles and general knowledge, pending human verification

### Draft Gold Article Texts (from `articles.json`)

**Article 54: Conditions of Payments for Idle Time**
```text
1/ Unless otherwise provided for in this
Proclamation or the relevant law, wages shall
be paid only for work performed.
2/ Not with standing Sub-Article (1) of this
Article, a worker shall be entitled to payment
of his wage if, while being ready to work, he
is unable to work due to an interruption in
the supply of tools or raw materials or due to
other causes not attributable to him.
```

Verdict: OK / CHANGE
If CHANGE, correct gold articles:
Missing articles a good answer must cite:
Applies (yes/no/unclear):

---
