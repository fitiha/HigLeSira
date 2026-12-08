# Proclamation No. 1156/2019 Parsing Quality Report

- **Source PDF:** `data/raw/proclamation_1156_2019.pdf` (103 pages)
- **Total articles found:** 193
- **Article number range:** 1 to 193
- **Articles with missing title:** 0 (None)
- **Articles with missing text:** 0 (None)
- **Numbering gaps (1..193):** 0 (None)
- **Duplicate article numbers:** 0 (None)
- **Stray Ethiopic boundary tokens cleaned:** 1 lines
- **Leaked header/footer text detected in final articles:** 0 (None)

## Stronger Quality Checks

- **Titles ending in a preposition/article/conjunction (`of/by/the/and/...`):** 0 (None)
- **Titles with remaining split-word pattern:** 7 — ["103 ('and Responibility' in 'Payment and Responibility to Pay')", "124 ('on Requst' in 'Consequence of Cancellation of Registration or Dissolution on Requst of Association')", "133 ('of Cllective' in 'Accession of Cllective Agreement')", "146 ('Ad Hoc' in 'Composition of Permanent or Ad Hoc Board')", "147 ('Ad Hoc' in 'Meeting Procedures of Permanent or Ad Hoc Boards')", "148 ('Ad Hoc' in 'Powers of Permanent or Ad Hoc Board')", "156 ('Ad Hoc' in 'Offences against Permanent or Ad Hoc Board')"]
- **Articles whose text ends in an ALL-CAPS line:** 0 (None)
- **Articles with suspiciously short text (< 40 chars):** 0 (None)
- **Articles with zero sub-articles whose text contains numbered markers:** 1 — [19]
- **Articles whose first sub-article marker is not 1:** 0 (None)
- **Mid-body bold lines encountered:** 1 — ['p.46 Art.88: 5']

## Notes

- Headings (`PART`, `CHAPTER`, `SECTION`, `SUB-SECTION`, and article titles) are detected using `pdfplumber` bold font metadata plus `top >= 48` cropping to exclude page headers.
- Body text preserves PDF wording verbatim (including original typos such as `assciations`, `Coutrs`) with whitespace normalized.
