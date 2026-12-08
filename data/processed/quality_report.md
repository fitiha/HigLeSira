# Proclamation No. 1156/2019 Parsing Quality Report

- **Source PDF:** `data/raw/proclamation_1156_2019.pdf` (103 pages)
- **Total articles found:** 193
- **Article number range:** 1 to 193
- **Articles with missing title:** None
- **Articles with missing text:** None
- **Numbering gaps (1..193):** None
- **Duplicate article numbers:** None
- **Page headers/footers stripped:** 206 lines
- **Stray Ethiopic boundary tokens cleaned:** 5 lines
- **Leaked header/footer text detected in final articles:** None

## Uncertainties & Notes

- Some PDF headings contain kerning spaces (e.g., `2 . De finitions`, `1 2. Obligations of an Employer`). Article numbers were normalized by stripping internal spaces on matching header lines, while body text was preserved verbatim without inventing or altering content.
- Multi-line `PART` / `CHAPTER` / `SECTION` subtitles: only the immediate line after `PART ...` or `CHAPTER ...` was joined as the subtitle; `SECTION ...` sub-headings were excluded from article bodies.
