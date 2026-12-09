import json
from pathlib import Path
from PIL import Image, ImageDraw

LOCATIONS_JSON = Path("data/processed/article_locations.json")
PAGES_DIR = Path("public/pdf-pages")
OUT_IMG_DIR = Path("data/processed/viewer_check")
OUT_MD = Path("data/processed/viewer_check.md")

TARGET_ARTICLES = [3, 2, 27, 43, 58, 77, 88, 163, 41, 11, 87, 61]


def main() -> None:
    data = json.loads(LOCATIONS_JSON.read_text(encoding="utf-8"))
    pages_meta = data["pages"]
    articles = data["articles"]

    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    md: list[str] = [
        "# PDF Viewer Highlight Verification Sheet",
        "",
        "Visual check of English (teal) and Amharic (amber) regions for 12 key articles.",
        "",
        "| Article | Page(s) | English Region (x0, y0, x1, y1) | Amharic Region (x0, y0, x1, y1) | Amharic Type | Crop |",
        "| ---: | :--- | :--- | :--- | :--- | :--- |",
    ]

    for num in TARGET_ARTICLES:
        rec = articles[str(num)]
        regions = rec["regions"]
        en_regs = [r for r in regions if r["column"] == "en"]
        am_regs = [r for r in regions if r["column"] == "am"]

        first_en = en_regs[0]
        pno = first_en["page"]
        first_am = next((r for r in am_regs if r["page"] == pno), am_regs[0])

        pw = pages_meta[str(pno)]["width"]
        ph = pages_meta[str(pno)]["height"]

        img = Image.open(PAGES_DIR / f"page-{pno:03d}.webp").convert("RGBA")
        iw, ih = img.size
        sx, sy = iw / pw, ih / ph

        overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        page_regs = [r for r in regions if r["page"] == pno]
        min_x, min_y, max_x, max_y = iw, ih, 0, 0
        for r in page_regs:
            x0 = int(r["x0"] * sx)
            y0 = int(r["y0"] * sy)
            x1 = int(r["x1"] * sx)
            y1 = int(r["y1"] * sy)
            min_x = min(min_x, x0)
            min_y = min(min_y, y0)
            max_x = max(max_x, x1)
            max_y = max(max_y, y1)
            if r["column"] == "en":
                draw.rectangle([x0, y0, x1, y1], outline=(15, 118, 110, 255), fill=(20, 184, 166, 45), width=3)
            else:
                draw.rectangle([x0, y0, x1, y1], outline=(180, 83, 9, 255), fill=(245, 158, 11, 45), width=3)

        combined = Image.alpha_composite(img, overlay).convert("RGB")
        pad = 24
        crop_box = (
            max(0, min_x - pad),
            max(0, min_y - pad),
            min(iw, max_x + pad),
            min(ih, max_y + pad),
        )
        cropped = combined.crop(crop_box)
        crop_name = f"art_{num}_p{pno}.png"
        cropped.save(OUT_IMG_DIR / crop_name)

        all_pages = sorted({r["page"] for r in regions})
        am_type = "approximate" if first_am["approx"] else "exact"
        en_str = f"({first_en['x0']}, {first_en['y0']}, {first_en['x1']}, {first_en['y1']})"
        am_str = f"({first_am['x0']}, {first_am['y0']}, {first_am['x1']}, {first_am['y1']})"
        md.append(
            f"| {num} | {', '.join(map(str, all_pages))} | `{en_str}` | `{am_str}` | {am_type} | `viewer_check/{crop_name}` |"
        )

    OUT_MD.write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"Generated {OUT_MD} with {len(TARGET_ARTICLES)} cropped images in {OUT_IMG_DIR}.")


if __name__ == "__main__":
    main()
