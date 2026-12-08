import json
import re
from pathlib import Path
import pdfplumber

RAW_PDF = Path("data/raw/proclamation_1156_2019.pdf")
OUT_JSON = Path("data/processed/articles.json")
OUT_REPORT = Path("data/processed/quality_report.md")

ETHIOPIC_RE = re.compile(r"[\u1200-\u137F\u1380-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]+")
HEADER_FOOTER_PATTERNS = [
    re.compile(r"^\s*www\.abyssinialaw\.com\s*$", re.IGNORECASE),
    re.compile(r"Federal Negarit Gazette\s+No\.\s*\d+", re.IGNORECASE),
    re.compile(r"^\s*‹\s*$"),
]
SIGNATURE_RE = re.compile(r"^\s*Done at Addis Ababa\b", re.IGNORECASE)

PART_RE = re.compile(r"^\s*PART\s+[A-Z]+\b")
CHAPTER_RE = re.compile(r"^\s*CHAPTER\s+[A-Z]+\b")
SECTION_RE = re.compile(r"^\s*SECTION\s+[A-Z]+\b")
ARTICLE_RE = re.compile(r"^\s*(\d(?:\s*\d){0,2})\s*\.\s*(.+)$")
ARTICLE_NO_DOT_RE = re.compile(r"^\s*(\d{1,3})\s+([A-Z][A-Za-z].*)$")
SUBARTICLE_RE = re.compile(r"^\s*(\d{1,2})\s*[\/)]\s*(.*)$")


def is_header_or_footer(line: str) -> bool:
    return any(p.search(line) for p in HEADER_FOOTER_PATTERNS)


def clean_line(line: str) -> tuple[str, bool]:
    """Remove stray Ethiopic characters from column boundary and normalize spaces."""
    had_ethiopic = bool(ETHIOPIC_RE.search(line))
    cleaned = ETHIOPIC_RE.sub("", line)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned, had_ethiopic


def split_sub_articles(body_lines: list[str]) -> list[dict[str, str]]:
    subs: list[dict[str, str]] = []
    current_num: str | None = None
    current_lines: list[str] = []

    for line in body_lines:
        m = SUBARTICLE_RE.match(line)
        if m:
            if current_num is not None:
                subs.append(
                    {
                        "number": current_num,
                        "text": "\n".join(current_lines).strip(),
                    }
                )
            current_num = m.group(1)
            rest = m.group(2).strip()
            current_lines = [rest] if rest else []
        elif current_num is not None:
            current_lines.append(line)

    if current_num is not None:
        subs.append(
            {
                "number": current_num,
                "text": "\n".join(current_lines).strip(),
            }
        )

    return subs


def parse_pdf() -> tuple[list[dict], dict]:
    articles: list[dict] = []
    stats = {
        "pages": 0,
        "stripped_headers": 0,
        "ethiopic_lines_cleaned": 0,
        "skipped_candidates": [],
        "leaked_header_checks": [],
    }

    right_lines: list[tuple[int, str]] = []
    with pdfplumber.open(RAW_PDF) as pdf:
        stats["pages"] = len(pdf.pages)
        for pno, page in enumerate(pdf.pages, start=1):
            # Skip page 1 preamble/TOC? Page 1 is preamble; Part One starts on page 2.
            crop_box = (page.width * 0.485, 0, page.width, page.height)
            txt = page.crop(crop_box).extract_text() or ""
            for raw_line in txt.splitlines():
                if is_header_or_footer(raw_line):
                    stats["stripped_headers"] += 1
                    continue
                cleaned, had_ethiopic = clean_line(raw_line)
                if had_ethiopic:
                    stats["ethiopic_lines_cleaned"] += 1
                if not cleaned:
                    continue
                right_lines.append((pno, cleaned))

    current_part: str | None = None
    current_chapter: str | None = None
    current_article: dict | None = None
    expecting_part_title = False
    expecting_chapter_title = False
    started = False
    last_article_num = 0

    for pno, line in right_lines:
        if SIGNATURE_RE.match(line):
            break

        if PART_RE.match(line):
            started = True
            current_part = line
            current_chapter = None
            expecting_part_title = True
            expecting_chapter_title = False
            continue

        if expecting_part_title:
            if not CHAPTER_RE.match(line) and not ARTICLE_RE.match(line):
                current_part = f"{current_part} - {line}"
                expecting_part_title = False
                continue
            expecting_part_title = False

        if CHAPTER_RE.match(line):
            current_chapter = line
            expecting_chapter_title = True
            continue

        if expecting_chapter_title:
            if not SECTION_RE.match(line) and not ARTICLE_RE.match(line):
                current_chapter = f"{current_chapter} - {line}"
                expecting_chapter_title = False
                continue
            expecting_chapter_title = False

        if SECTION_RE.match(line):
            # Section heading within a chapter; skip adding to article body
            continue

        if not started:
            continue

        m = ARTICLE_RE.match(line)
        m_nodot = None if m else ARTICLE_NO_DOT_RE.match(line)
        if m:
            num_str = re.sub(r"\s+", "", m.group(1))
            num = int(num_str)
            title = m.group(2).strip()
            # Validate sequential range to avoid matching inline numbers
            if 1 <= num <= 200 and num > last_article_num and num <= last_article_num + 5:
                if current_article is not None:
                    articles.append(current_article)
                current_article = {
                    "part": current_part,
                    "chapter": current_chapter,
                    "article_number": num,
                    "title": title,
                    "body_lines": [],
                    "page_start": pno,
                }
                last_article_num = num
                continue
            else:
                stats["skipped_candidates"].append(
                    f"p.{pno}: '{line}' (last_article={last_article_num})"
                )
        elif m_nodot:
            num = int(m_nodot.group(1))
            title = m_nodot.group(2).strip()
            if num == last_article_num + 1:
                if current_article is not None:
                    articles.append(current_article)
                current_article = {
                    "part": current_part,
                    "chapter": current_chapter,
                    "article_number": num,
                    "title": title,
                    "body_lines": [],
                    "page_start": pno,
                }
                last_article_num = num
                continue

        if current_article is not None:
            current_article["body_lines"].append(line)

    if current_article is not None:
        articles.append(current_article)

    final_articles: list[dict] = []
    for art in articles:
        body_lines = art["body_lines"]
        # Remove trailing ALL-CAPS section/part titles if any slipped into previous article
        text = "\n".join(body_lines).strip()
        if "abyssinialaw" in text.lower() or "negarit gazette no." in text.lower():
            stats["leaked_header_checks"].append(art["article_number"])
        sub_articles = split_sub_articles(body_lines)
        final_articles.append(
            {
                "part": art["part"],
                "chapter": art["chapter"],
                "article_number": art["article_number"],
                "title": art["title"],
                "text": text,
                "sub_articles": sub_articles,
            }
        )

    return final_articles, stats


def write_quality_report(articles: list[dict], stats: dict) -> None:
    nums = [a["article_number"] for a in articles]
    expected_max = max(nums) if nums else 0
    missing_nums = [i for i in range(1, expected_max + 1) if i not in nums]
    duplicates = sorted({n for n in nums if nums.count(n) > 1})
    missing_title = [a["article_number"] for a in articles if not a["title"].strip()]
    missing_text = [a["article_number"] for a in articles if not a["text"].strip()]

    lines = [
        "# Proclamation No. 1156/2019 Parsing Quality Report",
        "",
        f"- **Source PDF:** `{RAW_PDF}` ({stats['pages']} pages)",
        f"- **Total articles found:** {len(articles)}",
        f"- **Article number range:** {min(nums) if nums else 'N/A'} to {max(nums) if nums else 'N/A'}",
        f"- **Articles with missing title:** {missing_title if missing_title else 'None'}",
        f"- **Articles with missing text:** {missing_text if missing_text else 'None'}",
        f"- **Numbering gaps (1..{expected_max}):** {missing_nums if missing_nums else 'None'}",
        f"- **Duplicate article numbers:** {duplicates if duplicates else 'None'}",
        f"- **Page headers/footers stripped:** {stats['stripped_headers']} lines",
        f"- **Stray Ethiopic boundary tokens cleaned:** {stats['ethiopic_lines_cleaned']} lines",
        f"- **Leaked header/footer text detected in final articles:** {stats['leaked_header_checks'] if stats['leaked_header_checks'] else 'None'}",
        "",
        "## Uncertainties & Notes",
        "",
        "- Some PDF headings contain kerning spaces (e.g., `2 . De finitions`, `1 2. Obligations of an Employer`). Article numbers were normalized by stripping internal spaces on matching header lines, while body text was preserved verbatim without inventing or altering content.",
        "- Multi-line `PART` / `CHAPTER` / `SECTION` subtitles: only the immediate line after `PART ...` or `CHAPTER ...` was joined as the subtitle; `SECTION ...` sub-headings were excluded from article bodies.",
    ]

    if stats["skipped_candidates"]:
        lines.append("")
        lines.append("### Numbered lines inside article bodies (not treated as article headers)")
        lines.append("")
        for item in stats["skipped_candidates"][:30]:
            lines.append(f"- {item}")
        if len(stats["skipped_candidates"]) > 30:
            lines.append(f"- ... and {len(stats['skipped_candidates']) - 30} more")

    OUT_REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    articles, stats = parse_pdf()
    OUT_JSON.write_text(
        json.dumps(articles, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    write_quality_report(articles, stats)
    print(f"Parsed {len(articles)} articles -> {OUT_JSON}")
    print(f"Quality report -> {OUT_REPORT}")


if __name__ == "__main__":
    main()
