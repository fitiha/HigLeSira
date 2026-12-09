from pathlib import Path
import pypdfium2 as pdfium

RAW_PDF = Path("data/raw/proclamation_1156_2019.pdf")
OUT_DIR = Path("public/pdf-pages")
DPI = 150
QUALITY = 80


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pdf = pdfium.PdfDocument(str(RAW_PDF))
    scale = DPI / 72.0
    total = len(pdf)
    for idx in range(total):
        page = pdf[idx]
        bitmap = page.render(scale=scale)
        pil_img = bitmap.to_pil()
        out_path = OUT_DIR / f"page-{idx + 1:03d}.webp"
        pil_img.save(out_path, format="WEBP", quality=QUALITY)
    print(f"Rendered {total} PDF pages to {OUT_DIR} at {DPI} dpi (WebP q={QUALITY}).")


if __name__ == "__main__":
    main()
