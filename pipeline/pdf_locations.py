import json
import re
from pathlib import Path
import pdfplumber

RAW_PDF = Path("data/raw/proclamation_1156_2019.pdf")
ARTICLES_JSON = Path("data/processed/articles.json")
OUT_LOCATIONS = Path("data/processed/article_locations.json")
OUT_REPORT = Path("data/processed/locations_report.md")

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

ETH_HEADING_RE = re.compile(r"^\s*([፩-፼]+)\.\s+\S")
ETH_DIGITS = {
    "፩": 1, "፪": 2, "፫": 3, "፬": 4, "፭": 5,
    "፮": 6, "፯": 7, "፰": 8, "፱": 9,
    "፲": 10, "፳": 20, "፴": 30, "፵": 40, "፶": 50,
    "፷": 60, "፸": 70, "፹": 80, "፺": 90,
}


def ethiopic_to_int(s: str) -> int | None:
    """Convert standard Ethiopic numerals (1-200) to int."""
    total = 0
    current = 0
    for ch in s:
        if ch in ETH_DIGITS:
            current += ETH_DIGITS[ch]
        elif ch == "፻":  # 100
            total += (current if current > 0 else 1) * 100
            current = 0
        else:
            return None
    val = total + current
    return val if 1 <= val <= 250 else None


def is_header_or_footer(line: str) -> bool:
    return any(p.search(line) for p in HEADER_FOOTER_PATTERNS)


def clean_en_tokens(text: str) -> str:
    cleaned = ETHIOPIC_RE.sub("", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def group_words_into_lines(words: list[dict]) -> list[dict]:
    grouped: list[list[dict]] = []
    for w in words:
        if not grouped or abs(w["top"] - grouped[-1][0]["top"]) > 3.5:
            grouped.append([w])
        else:
            grouped[-1].append(w)

    lines = []
    for lw in grouped:
        lw.sort(key=lambda x: x["x0"])
        raw_line = " ".join(w["text"] for w in lw)
        x0 = min(w["x0"] for w in lw)
        x1 = max(w["x1"] for w in lw)
        top = min(w["top"] for w in lw)
        bottom = max(w["bottom"] for w in lw)
        is_bold = all("Bold" in w.get("fontname", "") for w in lw)
        lines.append({
            "raw": raw_line,
            "x0": x0,
            "y0": top,
            "x1": x1,
            "y1": bottom,
            "is_bold": is_bold,
        })
    return lines


def build_regions_from_lines(
    span_lines: list[dict],
    col: str,
    approx: bool,
    method: str,
    page_dims: dict[int, tuple[float, float]],
    pad: float = 2.0,
) -> list[dict]:
    by_page: dict[int, list[dict]] = {}
    for ln in span_lines:
        by_page.setdefault(ln["page"], []).append(ln)

    regions = []
    for pno in sorted(by_page.keys()):
        pls = by_page[pno]
        pw, ph = page_dims[pno]
        if col == "en":
            x0 = max(0.0, min(l["x0"] for l in pls) - pad)
            x1 = min(pw, max(l["x1"] for l in pls) + pad)
        else:
            x0 = max(0.0, min(l["x0"] for l in pls) - pad)
            x1 = min(pw * 0.485, max(l["x1"] for l in pls) + pad)
        y0 = max(0.0, min(l["y0"] for l in pls) - pad)
        y1 = min(ph, max(l["y1"] for l in pls) + pad)
        regions.append({
            "page": pno,
            "column": col,
            "x0": round(x0, 2),
            "y0": round(y0, 2),
            "x1": round(x1, 2),
            "y1": round(y1, 2),
            "approx": approx,
            "method": method,
        })
    return regions


def main() -> None:
    expected_articles = json.loads(ARTICLES_JSON.read_text(encoding="utf-8"))
    expected_nums = [a["article_number"] for a in expected_articles]
    title_by_num = {a["article_number"]: a["title"] for a in expected_articles}

    page_dims: dict[int, tuple[float, float]] = {}
    en_lines_all: list[dict] = []
    am_lines_all: list[dict] = []

    with pdfplumber.open(RAW_PDF) as pdf:
        total_pages = len(pdf.pages)
        for pno in range(1, total_pages + 1):
            page = pdf.pages[pno - 1]
            pw, ph = float(page.width), float(page.height)
            page_dims[pno] = (pw, ph)
            if pno < 2:
                continue

            # Right column (English)
            en_crop = page.crop((pw * 0.485, 48, pw, ph))
            en_words = en_crop.extract_words(extra_attrs=["fontname", "size"])
            for ln in group_words_into_lines(en_words):
                if is_header_or_footer(ln["raw"]):
                    continue
                cleaned = clean_en_tokens(ln["raw"])
                if not cleaned:
                    continue
                en_lines_all.append({
                    "page": pno,
                    "text": cleaned,
                    "x0": ln["x0"],
                    "y0": ln["y0"],
                    "x1": ln["x1"],
                    "y1": ln["y1"],
                    "is_bold": ln["is_bold"],
                })

            # Left column (Amharic)
            am_crop = page.crop((0, 48, pw * 0.485, ph))
            am_words = am_crop.extract_words(extra_attrs=["fontname", "size"])
            for ln in group_words_into_lines(am_words):
                txt = ln["raw"].strip()
                if not txt or "Ød‰L" in txt or "Uz¤È" in txt:
                    continue
                am_lines_all.append({
                    "page": pno,
                    "text": txt,
                    "x0": ln["x0"],
                    "y0": ln["y0"],
                    "x1": ln["x1"],
                    "y1": ln["y1"],
                })

    # Locate English article spans
    en_spans: dict[int, list[dict]] = {}
    current_num: int | None = None
    last_num = 0
    heading_mode: str | None = None

    for ln in en_lines_all:
        txt = ln["text"]
        if SIGNATURE_RE.match(txt):
            current_num = None
            break

        if ln["is_bold"]:
            if PART_RE.match(txt) or CHAPTER_RE.match(txt) or SECTION_RE.match(txt):
                current_num = None
                heading_mode = "struct"
                continue
            m = ARTICLE_RE.match(txt)
            if m:
                num = int(m.group(1))
                if 1 <= num <= 200 and num > last_num and num <= last_num + 5:
                    current_num = num
                    last_num = num
                    heading_mode = "article"
                    en_spans[num] = [ln]
                    continue
            if heading_mode == "struct":
                continue

        heading_mode = None
        if current_num is not None:
            en_spans[current_num].append(ln)

    # Locate Amharic article headings sequentially
    am_heading_indices: dict[int, int] = {}
    last_am = 0
    for idx, ln in enumerate(am_lines_all):
        m = ETH_HEADING_RE.match(ln["text"])
        if m:
            num = ethiopic_to_int(m.group(1))
            if num is not None and num > last_am and num <= last_am + 5 and num <= 193:
                am_heading_indices[num] = idx
                last_am = num

    sorted_am_nums = sorted(am_heading_indices.keys())
    am_spans: dict[int, list[dict]] = {}
    for i, num in enumerate(sorted_am_nums):
        start_idx = am_heading_indices[num]
        end_idx = (
            am_heading_indices[sorted_am_nums[i + 1]]
            if i + 1 < len(sorted_am_nums)
            else len(am_lines_all)
        )
        # Trim at signature/end if on last page
        span = am_lines_all[start_idx:end_idx]
        if num == 193:
            trimmed = []
            for ln in span:
                if "አዲስ አበባ" in ln["text"] and "ቀን" in ln["text"]:
                    break
                trimmed.append(ln)
            span = trimmed if trimmed else span[:10]
        am_spans[num] = span

    # Build final article_locations.json
    articles_out: dict[str, dict] = {}
    approx_am_articles: list[int] = []
    exact_am_count = 0

    for num in expected_nums:
        en_reg = build_regions_from_lines(
            en_spans.get(num, []),
            col="en",
            approx=False,
            method="exact_bold_heading",
            page_dims=page_dims,
        )

        # Only trust exact Amharic span if it overlaps or is within 1 page of English start
        use_exact_am = False
        if num in am_spans and en_reg:
            am_start_page = am_spans[num][0]["page"]
            en_start_page = en_reg[0]["page"]
            if abs(am_start_page - en_start_page) <= 1 and len(am_spans[num]) > 0:
                use_exact_am = True

        if use_exact_am:
            am_reg = build_regions_from_lines(
                am_spans[num],
                col="am",
                approx=False,
                method="exact_ethiopic_heading",
                page_dims=page_dims,
            )
            exact_am_count += 1
        else:
            approx_am_articles.append(num)
            am_reg = []
            for r in en_reg:
                pw, _ = page_dims[r["page"]]
                am_reg.append({
                    "page": r["page"],
                    "column": "am",
                    "x0": 54.0,
                    "y0": r["y0"],
                    "x1": round(pw * 0.475, 2),
                    "y1": r["y1"],
                    "approx": True,
                    "method": "fallback_english_vertical_span",
                })

        articles_out[str(num)] = {
            "article_number": num,
            "title": title_by_num[num],
            "regions": en_reg + am_reg,
        }

    payload = {
        "pages": {
            str(pno): {"width": round(w, 2), "height": round(h, 2)}
            for pno, (w, h) in page_dims.items()
        },
        "articles": articles_out,
    }
    OUT_LOCATIONS.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # Validation
    failures: list[str] = []
    articles_per_page: dict[int, int] = {}

    with pdfplumber.open(RAW_PDF) as pdf:
        for num in expected_nums:
            rec = articles_out.get(str(num))
            if not rec:
                failures.append(f"Article {num}: missing from output")
                continue
            en_regs = [r for r in rec["regions"] if r["column"] == "en"]
            am_regs = [r for r in rec["regions"] if r["column"] == "am"]
            if not en_regs:
                failures.append(f"Article {num}: no English region")
                continue
            if not am_regs:
                failures.append(f"Article {num}: no Amharic region")

            for r in rec["regions"]:
                pw, ph = page_dims[r["page"]]
                if not (0 <= r["x0"] < r["x1"] <= pw and 0 <= r["y0"] < r["y1"] <= ph):
                    failures.append(f"Article {num} p{r['page']} {r['column']}: box out of bounds")

            for r in en_regs:
                articles_per_page[r["page"]] = articles_per_page.get(r["page"], 0) + 1

            # Re-extract first English box and verify it starts with article number and excludes next article
            first_en = en_regs[0]
            page = pdf.pages[first_en["page"] - 1]
            extracted = (
                page.crop((first_en["x0"], first_en["y0"], first_en["x1"], first_en["y1"]))
                .extract_text()
                or ""
            )
            cleaned_ext = clean_en_tokens(extracted)
            compact_prefix = re.sub(r"\s+", "", cleaned_ext[:24])
            if not compact_prefix.startswith(str(num)):
                failures.append(
                    f"Article {num} p{first_en['page']}: extracted text does not start with {num} (got: {cleaned_ext[:50]!r})"
                )
            next_num = num + 1
            if next_num in title_by_num:
                next_title_first = title_by_num[next_num].split()[0]
                if re.search(rf"(?:^|\n)\s*{next_num}\.\s+{re.escape(next_title_first)}", extracted):
                    failures.append(
                        f"Article {num} p{first_en['page']}: leaked next article {next_num} heading"
                    )

    report_lines = [
        "# PDF Article Locations Validation Report",
        "",
        f"- **Total PDF pages:** {len(page_dims)}",
        f"- **Articles located:** {len(articles_out)} / {len(expected_nums)}",
        f"- **Exact Amharic regions:** {exact_am_count}",
        f"- **Approximate Amharic regions:** {len(approx_am_articles)}",
        f"- **Validation failures:** {len(failures)}",
        "",
        "## Approximate Amharic Regions",
        "",
        ", ".join(str(n) for n in approx_am_articles) if approx_am_articles else "None (all 193 detected by Ethiopic heading).",
        "",
        "## Failures",
        "",
        *(failures if failures else ["None."]),
        "",
        "## English Articles per Page",
        "",
        "| Page | Articles |",
        "| ---: | ---: |",
        *[f"| {p} | {articles_per_page[p]} |" for p in sorted(articles_per_page.keys())],
        "",
    ]
    OUT_REPORT.write_text("\n".join(report_lines), encoding="utf-8")
    print(f"Located {len(articles_out)} articles | Exact AM: {exact_am_count} | Approx AM: {len(approx_am_articles)} | Failures: {len(failures)}")


if __name__ == "__main__":
    main()
