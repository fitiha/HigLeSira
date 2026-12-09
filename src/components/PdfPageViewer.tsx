"use client";

import { useEffect, useMemo, useState } from "react";
import { useT } from "@/i18n/context";
import type { PageDimension, PdfRegion } from "@/lib/locations";

interface PdfPageViewerProps {
  articleNumber: number;
  regions: PdfRegion[];
  pages: Record<string, PageDimension>;
  totalPages?: number;
}

export function PdfPageViewer({
  articleNumber,
  regions,
  pages,
  totalPages = 103,
}: PdfPageViewerProps) {
  const { t } = useT();
  const articlePages = useMemo(
    () => Array.from(new Set(regions.map((r) => r.page))).sort((a, b) => a - b),
    [regions]
  );
  const startPage = articlePages[0] ?? 2;

  const [currentPage, setCurrentPage] = useState<number>(startPage);
  const [zoom, setZoom] = useState<number>(1);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  useEffect(() => {
    setCurrentPage(startPage);
    setZoom(1);
    setImgLoaded(false);
  }, [articleNumber, startPage]);

  const pageRegions = useMemo(
    () => regions.filter((r) => r.page === currentPage),
    [regions, currentPage]
  );

  const dims = pages[String(currentPage)] ?? { width: 612, height: 792 };
  const pageSrc = `/pdf-pages/page-${String(currentPage).padStart(3, "0")}.webp`;
  const pdfHref = `/law/proclamation_1156_2019.pdf#page=${currentPage}`;

  const goPage = (p: number) => {
    const clamped = Math.max(1, Math.min(totalPages, p));
    if (clamped !== currentPage) {
      setImgLoaded(false);
      setCurrentPage(clamped);
    }
  };

  return (
    <div
      className="space-y-3"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          goPage(currentPage - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          goPage(currentPage + 1);
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
        } else if (e.key === "-") {
          e.preventDefault();
          setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))));
        }
      }}
    >
      {/* Legend */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 text-xs space-y-2">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="inline-block h-3 w-3 rounded-xs border-2 border-teal-700 bg-teal-500/25 dark:border-teal-300" />
            {t("pdf_legend_en")}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="inline-block h-3 w-3 rounded-xs border-2 border-amber-700 bg-amber-500/25 dark:border-amber-300" />
            {t("pdf_legend_am")}
          </span>
          {pageRegions.some((r) => r.approx) && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-950 dark:bg-amber-950/60 dark:text-amber-200">
              {t("pdf_legend_approx")}
            </span>
          )}
        </div>
        <p className="text-[11px] font-semibold text-[var(--foreground)]">
          {t("pdf_legend_authoritative")}
        </p>
      </div>

      {/* Article Page Tabs (if article spans multiple pages) */}
      {articlePages.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {articlePages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => goPage(p)}
              className={`min-h-[32px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                currentPage === p
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              p. {p}
            </button>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => goPage(currentPage - 1)}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            {t("pdf_prev_page")}
          </button>
          <span className="px-1.5 font-mono text-[var(--muted)]">
            {t("pdf_page_of", { page: currentPage, total: totalPages })}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => goPage(currentPage + 1)}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            {t("pdf_next_page")}
          </button>
          {currentPage !== startPage && (
            <button
              type="button"
              onClick={() => goPage(startPage)}
              className="min-h-[34px] rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-1 font-medium text-[var(--accent)] hover:bg-[var(--accent)]/20"
            >
              {t("pdf_jump_start", { page: startPage })}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
            }
            disabled={zoom <= 1}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            {t("pdf_zoom_out")}
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2 py-1 font-mono text-[11px] hover:bg-[var(--surface-muted)]"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
            }
            disabled={zoom >= 2.5}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            {t("pdf_zoom_in")}
          </button>
        </div>
      </div>

      {/* Page image + highlight overlays */}
      <div className="relative max-h-[68vh] overflow-auto rounded-lg border border-[var(--border)] bg-neutral-100 dark:bg-neutral-900 touch-pan-x touch-pan-y">
        {!imgLoaded && (
          <div
            className="flex h-64 w-full items-center justify-center text-xs text-[var(--muted)] animate-pulse"
            aria-busy="true"
          >
            {t("pdf_loading")}
          </div>
        )}
        <div
          className="relative mx-auto origin-top-left"
          style={{
            width: `${zoom * 100}%`,
            display: imgLoaded ? "block" : "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pageSrc}
            alt={t("pdf_page_alt", { page: currentPage })}
            onLoad={() => setImgLoaded(true)}
            className="block h-auto w-full select-none"
          />
          {pageRegions.map((r, idx) => {
            const left = (r.x0 / dims.width) * 100;
            const top = (r.y0 / dims.height) * 100;
            const width = ((r.x1 - r.x0) / dims.width) * 100;
            const height = ((r.y1 - r.y0) / dims.height) * 100;
            const isEn = r.column === "en";
            return (
              <div
                key={`${r.column}-${idx}`}
                data-pdf-highlight={r.column}
                data-approx={r.approx ? "true" : "false"}
                aria-label={`${isEn ? "English" : "Amharic"} region for Article ${articleNumber}${r.approx ? " (approximate)" : ""}`}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
                className={`pointer-events-none absolute rounded-xs border-2 ${
                  isEn
                    ? "border-teal-700 bg-teal-500/18"
                    : "border-amber-700 bg-amber-500/18"
                }`}
              >
                {r.approx && (
                  <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-amber-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {t("pdf_legend_approx")}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Open full PDF link */}
      <div className="flex items-center justify-end">
        <a
          href={pdfHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[34px] items-center text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          {t("pdf_open_full", { page: currentPage })} →
        </a>
      </div>
    </div>
  );
}
