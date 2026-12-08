import json
import random
import re
from pathlib import Path
import pdfplumber
from spellchecker import SpellChecker

RAW_PDF = Path("data/raw/proclamation_1156_2019.pdf")
OUT_JSON = Path("data/processed/articles.json")
OUT_REPORT = Path("data/processed/quality_report.md")
OUT_CLEANING_LOG = Path("data/processed/cleaning_log.md")
OUT_VERIFICATION = Path("data/processed/verification_sample.md")

ETHIOPIC_RE = re.compile(r"[\u1200-\u137F\u1380-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]+")
HEADER_FOOTER_PATTERNS = [
    re.compile(r"^\s*www\.abyssinialaw\.com\s*$", re.IGNORECASE),
    re.compile(r"Federal Negarit Gazette\s+No\.\s*\d+", re.IGNORECASE),
    re.compile(r"^\s*‹\s*$"),
]
SIGNATURE_RE = re.compile(r"^\s*Done at Addis Ababa\b", re.IGNORECASE)

PART_RE = re.compile(r"^\s*PART\s+[A-Z]+\b")
CHAPTER_RE = re.compile(r"^\s*(?:CHAPTER|CHPTER|CHAPETER)\s+[A-Z]+\b")
SECTION_RE = re.compile(r"^\s*(?:SUB-)?SECTION\s+[A-Z]+\b")
ARTICLE_RE = re.compile(r"^\s*(\d{1,3})\s*\.?\s+([A-Za-z].*)$")
SUBARTICLE_RE = re.compile(r"^\s*(?:\((\d{1,2})\)|(\d{1,2})\s*[\/)])\s*(.*)$")

TRAILING_FUNCTION_WORDS = {
    "of",
    "by",
    "the",
    "and",
    "or",
    "for",
    "to",
    "in",
    "on",
    "at",
    "with",
    "from",
    "as",
    "into",
    "under",
    "upon",
    "between",
    "without",
    "against",
    "a",
    "an",
}

# Conservative English dictionary for validating joined title fragments.
# Include common British/legal spellings used in Ethiopian statutes.
SPELL = SpellChecker(language="en")
SPELL.word_frequency.load_words(["offences", "labour", "organisations", "counselling"])


def is_header_or_footer(line: str) -> bool:
    return any(p.search(line) for p in HEADER_FOOTER_PATTERNS)


def clean_text_tokens(text: str) -> tuple[str, bool]:
    had_ethiopic = bool(ETHIOPIC_RE.search(text))
    cleaned = ETHIOPIC_RE.sub("", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned, had_ethiopic


def is_real_word(word: str) -> bool:
    w = word.lower()
    if len(w) == 1:
        return w in {"a", "i"}
    return bool(SPELL.known([w]))


def clean_title_split_words(title_raw: str) -> str:
    """Conservatively join adjacent alphabetic fragments in titles when the joined result is a real English word."""
    tokens = title_raw.split()
    if len(tokens) < 2:
        return title_raw

    out: list[str] = []
    i = 0
    while i < len(tokens):
        if i + 1 < len(tokens):
            t1, t2 = tokens[i], tokens[i + 1]
            # Strip trailing punctuation on t2 only if needed? Keep strictly alphabetic to be conservative.
            if t1.isalpha() and t2.isalpha():
                joined = t1 + t2
                if (not is_real_word(t1) or not is_real_word(t2)) and is_real_word(joined):
                    out.append(joined)
                    i += 2
                    continue
        out.append(tokens[i])
        i += 1
    return " ".join(out)


def split_sub_articles(body_lines: list[str]) -> list[dict[str, str]]:
    subs: list[dict[str, str]] = []
    current_num: str | None = None
    current_lines: list[str] = []

    for line in body_lines:
        m = SUBARTICLE_RE.match(line)
        if m:
            num_val = int(m.group(1) or m.group(2))
            expected = 1 if current_num is None else int(current_num) + 1
            if num_val == expected:
                if current_num is not None:
                    subs.append(
                        {
                            "number": current_num,
                            "text": "\n".join(current_lines).strip(),
                        }
                    )
                current_num = str(num_val)
                rest = m.group(3).strip()
                current_lines = [rest] if rest else []
                continue
        if current_num is not None:
            current_lines.append(line)

    if current_num is not None:
        subs.append(
            {
                "number": current_num,
                "text": "\n".join(current_lines).strip(),
            }
        )

    return subs


def extract_right_column_lines() -> tuple[list[dict], int, int, dict[int, str]]:
    lines_out: list[dict] = []
    ethiopic_cleaned = 0
    raw_pages_text: dict[int, str] = {}

    with pdfplumber.open(RAW_PDF) as pdf:
        total_pages = len(pdf.pages)
        for pno in range(2, total_pages + 1):
            page = pdf.pages[pno - 1]
            crop = page.crop((page.width * 0.485, 48, page.width, page.height))
            raw_pages_text[pno] = crop.extract_text() or ""
            words = crop.extract_words(extra_attrs=["fontname", "size"])

            grouped: list[list[dict]] = []
            for w in words:
                if not grouped or abs(w["top"] - grouped[-1][0]["top"]) > 3.5:
                    grouped.append([w])
                else:
                    grouped[-1].append(w)

            for line_words in grouped:
                line_words.sort(key=lambda x: x["x0"])
                raw_line = " ".join(w["text"] for w in line_words)
                if is_header_or_footer(raw_line):
                    continue
                cleaned, had_ethiopic = clean_text_tokens(raw_line)
                if had_ethiopic:
                    ethiopic_cleaned += 1
                if not cleaned:
                    continue
                is_bold = all("Bold" in w.get("fontname", "") for w in line_words)
                lines_out.append(
                    {
                        "page": pno,
                        "text": cleaned,
                        "is_bold": is_bold,
                    }
                )

    return lines_out, total_pages, ethiopic_cleaned, raw_pages_text


def parse_pdf() -> tuple[list[dict], dict, list[dict], dict[int, str]]:
    lines, total_pages, ethiopic_cleaned, raw_pages_text = extract_right_column_lines()

    articles: list[dict] = []
    cleaning_changes: list[dict] = []
    stats = {
        "pages": total_pages,
        "ethiopic_lines_cleaned": ethiopic_cleaned,
        "mid_body_bold_lines": [],
    }

    current_part: str | None = None
    current_chapter: str | None = None
    current_article: dict | None = None
    heading_mode: str | None = None  # "part" | "chapter" | "section" | "article_title"
    started = False
    last_article_num = 0

    def flush_article() -> None:
        nonlocal current_article
        if current_article is not None:
            articles.append(current_article)
            current_article = None

    for item in lines:
        pno = item["page"]
        line = item["text"]
        is_bold = item["is_bold"]

        if SIGNATURE_RE.match(line):
            break

        if is_bold:
            if PART_RE.match(line):
                flush_article()
                started = True
                current_part = line
                current_chapter = None
                heading_mode = "part"
                continue

            if CHAPTER_RE.match(line):
                flush_article()
                current_chapter = line
                heading_mode = "chapter"
                continue

            if SECTION_RE.match(line):
                flush_article()
                heading_mode = "section"
                continue

            m_art = ARTICLE_RE.match(line)
            if m_art:
                num = int(m_art.group(1))
                if 1 <= num <= 200 and num > last_article_num and num <= last_article_num + 5:
                    flush_article()
                    current_article = {
                        "part": current_part,
                        "chapter": current_chapter,
                        "article_number": num,
                        "title_lines": [m_art.group(2).strip()],
                        "body_lines": [],
                        "page_start": pno,
                        "page_end": pno,
                    }
                    last_article_num = num
                    heading_mode = "article_title"
                    continue

            # Continuation of an active bold heading
            if heading_mode == "part":
                current_part = f"{current_part} - {line}" if " - " not in (current_part or "") else f"{current_part} {line}"
                continue
            if heading_mode == "chapter":
                current_chapter = f"{current_chapter} - {line}" if " - " not in (current_chapter or "") else f"{current_chapter} {line}"
                continue
            if heading_mode == "section":
                continue
            if heading_mode == "article_title" and current_article is not None:
                current_article["title_lines"].append(line)
                continue

            if started and current_article is not None:
                stats["mid_body_bold_lines"].append(f"p.{pno} Art.{current_article['article_number']}: {line}")

        if not started:
            continue

        # Non-bold line ends any active heading mode
        heading_mode = None
        if current_article is not None:
            current_article["body_lines"].append(line)
            current_article["page_end"] = pno

    flush_article()

    final_articles: list[dict] = []
    for art in articles:
        title_raw = re.sub(r"\s+", " ", " ".join(art["title_lines"])).strip()
        title_clean = clean_title_split_words(title_raw)
        if title_clean != title_raw:
            cleaning_changes.append(
                {
                    "article_number": art["article_number"],
                    "before": title_raw,
                    "after": title_clean,
                }
            )

        body_lines = art["body_lines"]
        text = "\n".join(body_lines).strip()
        sub_articles = split_sub_articles(body_lines)

        final_articles.append(
            {
                "part": art["part"],
                "chapter": art["chapter"],
                "article_number": art["article_number"],
                "title_raw": title_raw,
                "title": title_clean,
                "text": text,
                "sub_articles": sub_articles,
                "page_start": art["page_start"],
                "page_end": art["page_end"],
            }
        )

    return final_articles, stats, cleaning_changes, raw_pages_text


def write_cleaning_log(changes: list[dict]) -> None:
    lines = [
        "# Title Cleaning Log",
        "",
        f"Total title changes: {len(changes)}",
        "",
        "| Article | Before (`title_raw`) | After (`title`) |",
        "| ---: | :--- | :--- |",
    ]
    for c in changes:
        lines.append(f"| {c['article_number']} | {c['before']} | {c['after']} |")
    OUT_CLEANING_LOG.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_quality_report(articles: list[dict], stats: dict) -> None:
    nums = [a["article_number"] for a in articles]
    expected_max = max(nums) if nums else 0
    missing_nums = [i for i in range(1, expected_max + 1) if i not in nums]
    duplicates = sorted({n for n in nums if nums.count(n) > 1})
    missing_title = [a["article_number"] for a in articles if not a["title"].strip()]
    missing_text = [a["article_number"] for a in articles if not a["text"].strip()]
    leaked_headers = [
        a["article_number"]
        for a in articles
        if "abyssinialaw" in a["text"].lower() or "negarit gazette no." in a["text"].lower()
    ]

    # Stronger checks
    trailing_prep_titles = []
    split_word_titles = []
    ending_all_caps = []
    short_text_articles = []
    zero_subs_with_markers = []
    first_sub_not_one = []

    marker_in_text_re = re.compile(r"(?:^|\n)\s*(?:\(\d{1,2}\)|\d{1,2}\s*[\/)])")

    for a in articles:
        n = a["article_number"]
        title_words = a["title"].split()
        if title_words and title_words[-1].lower().strip(".,;:") in TRAILING_FUNCTION_WORDS:
            trailing_prep_titles.append(f"{n} ({a['title']})")

        # Remaining split-word pattern: two adjacent alpha words where either is not a real word
        for w1, w2 in zip(title_words, title_words[1:]):
            if w1.isalpha() and w2.isalpha():
                if not is_real_word(w1) or not is_real_word(w2):
                    split_word_titles.append(f"{n} ('{w1} {w2}' in '{a['title']}')")
                    break

        body_lines = [ln.strip() for ln in a["text"].splitlines() if ln.strip()]
        if body_lines:
            last_line = body_lines[-1]
            alpha_chars = [c for c in last_line if c.isalpha()]
            if len(alpha_chars) >= 4 and all(c.isupper() for c in alpha_chars):
                ending_all_caps.append(f"{n} ({last_line})")

        if len(a["text"]) < 40:
            short_text_articles.append(f"{n} ({len(a['text'])} chars)")

        if len(a["sub_articles"]) == 0 and marker_in_text_re.search(a["text"]):
            zero_subs_with_markers.append(n)

        if len(a["sub_articles"]) > 0 and a["sub_articles"][0]["number"] != "1":
            first_sub_not_one.append(f"{n} (starts at {a['sub_articles'][0]['number']})")

    def fmt(items: list) -> str:
        return f"{len(items)} — {items}" if items else "0 (None)"

    lines = [
        "# Proclamation No. 1156/2019 Parsing Quality Report",
        "",
        f"- **Source PDF:** `{RAW_PDF}` ({stats['pages']} pages)",
        f"- **Total articles found:** {len(articles)}",
        f"- **Article number range:** {min(nums) if nums else 'N/A'} to {max(nums) if nums else 'N/A'}",
        f"- **Articles with missing title:** {fmt(missing_title)}",
        f"- **Articles with missing text:** {fmt(missing_text)}",
        f"- **Numbering gaps (1..{expected_max}):** {fmt(missing_nums)}",
        f"- **Duplicate article numbers:** {fmt(duplicates)}",
        f"- **Stray Ethiopic boundary tokens cleaned:** {stats['ethiopic_lines_cleaned']} lines",
        f"- **Leaked header/footer text detected in final articles:** {fmt(leaked_headers)}",
        "",
        "## Stronger Quality Checks",
        "",
        f"- **Titles ending in a preposition/article/conjunction (`of/by/the/and/...`):** {fmt(trailing_prep_titles)}",
        f"- **Titles with remaining split-word pattern:** {fmt(split_word_titles)}",
        f"- **Articles whose text ends in an ALL-CAPS line:** {fmt(ending_all_caps)}",
        f"- **Articles with suspiciously short text (< 40 chars):** {fmt(short_text_articles)}",
        f"- **Articles with zero sub-articles whose text contains numbered markers:** {fmt(zero_subs_with_markers)}",
        f"- **Articles whose first sub-article marker is not 1:** {fmt(first_sub_not_one)}",
        f"- **Mid-body bold lines encountered:** {fmt(stats['mid_body_bold_lines'])}",
        "",
        "## Notes",
        "",
        "- Headings (`PART`, `CHAPTER`, `SECTION`, `SUB-SECTION`, and article titles) are detected using `pdfplumber` bold font metadata plus `top >= 48` cropping to exclude page headers.",
        "- Body text preserves PDF wording verbatim (including original typos such as `assciations`, `Coutrs`) with whitespace normalized.",
    ]
    OUT_REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_verification_sample(articles: list[dict], raw_pages_text: dict[int, str]) -> None:
    by_num = {a["article_number"]: a for a in articles}
    required = [3, 24, 25, 26, 28, 41, 156]
    remaining_pool = [n for n in range(1, 194) if n not in required]
    random.seed(1156)
    random_eight = sorted(random.sample(remaining_pool, 8))
    sample_nums = sorted(required + random_eight)

    lines = [
        "# Verification Sample (15 Articles)",
        "",
        f"Articles included: {sample_nums} (required: {required}; random: {random_eight})",
        "",
    ]

    for n in sample_nums:
        a = by_num[n]
        p_start, p_end = a["page_start"], a["page_end"]
        raw_chunk = "\n".join(
            f"[Page {p}]\n{raw_pages_text.get(p, '')}" for p in range(p_start, p_end + 1)
        )
        # Trim raw_chunk around the article header so it's focused
        num_pat = r"\s*".join(list(str(n)))
        m = re.search(rf"(?:^|\n)\s*{num_pat}\s*\.?\s+", raw_chunk)
        if m:
            start_idx = max(0, m.start() - 40)
            raw_excerpt = raw_chunk[start_idx : start_idx + 1200].strip()
        else:
            raw_excerpt = raw_chunk[:1200].strip()

        lines.extend(
            [
                f"## Article {n} (Pages {p_start}–{p_end})",
                "",
                f"- **Part:** {a['part']}",
                f"- **Chapter:** {a['chapter']}",
                f"- **`title_raw`:** {a['title_raw']}",
                f"- **`title`:** {a['title']}",
                f"- **Sub-articles:** {len(a['sub_articles'])}",
                "",
                "### Parsed Text",
                "```text",
                a["text"],
                "```",
                "",
                "### Raw PDF Right-Column Excerpt",
                "```text",
                raw_excerpt,
                "```",
                "",
            ]
        )

    OUT_VERIFICATION.write_text("\n".join(lines), encoding="utf-8")


def print_structure_summary(articles: list[dict]) -> None:
    print("\n=== PARTS & CHAPTERS STRUCTURE ===")
    groups: list[tuple[str | None, str | None, int, int]] = []
    for a in articles:
        key = (a["part"], a["chapter"])
        if not groups or (groups[-1][0], groups[-1][1]) != key:
            groups.append((a["part"], a["chapter"], a["article_number"], a["article_number"]))
        else:
            p, c, s, _ = groups[-1]
            groups[-1] = (p, c, s, a["article_number"])

    for p, c, s, e in groups:
        print(f"  {p} | {c} -> Articles {s}–{e}")


def main() -> None:
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    articles, stats, cleaning_changes, raw_pages_text = parse_pdf()

    OUT_JSON.write_text(
        json.dumps(articles, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    write_cleaning_log(cleaning_changes)
    write_quality_report(articles, stats)
    write_verification_sample(articles, raw_pages_text)

    print(f"Parsed {len(articles)} articles -> {OUT_JSON}")
    print(f"Cleaning log ({len(cleaning_changes)} changes) -> {OUT_CLEANING_LOG}")
    print(f"Quality report -> {OUT_REPORT}")
    print(f"Verification sample -> {OUT_VERIFICATION}")
    print_structure_summary(articles)


if __name__ == "__main__":
    main()
