"use client";

import { useMemo, useState } from "react";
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

  const [viewState, setViewState] = useState<{
    artNum: number;
    page: number;
    zoom: number;
    loaded: boolean;
  }>({
    artNum: articleNumber,
    page: startPage,
    zoom: 1,
    loaded: false,
  });

  const currentPage =
    viewState.artNum === articleNumber ? viewState.page : startPage;
  const zoom = viewState.artNum === articleNumber ? viewState.zoom : 1;
  const imgLoaded = viewState.artNum === articleNumber ? viewState.loaded : false;

  const setZoom = (fn: ((prev: number) => number) | number) => {
    setViewState((prev) => {
      const baseZoom = prev.artNum === articleNumber ? prev.zoom : 1;
      const basePage = prev.artNum === articleNumber ? prev.page : startPage;
      const baseLoaded = prev.artNum === articleNumber ? prev.loaded : false;
      const nextZoom = typeof fn === "function" ? fn(baseZoom) : fn;
      return {
        artNum: articleNumber,
        page: basePage,
        zoom: nextZoom,
        loaded: baseLoaded,
      };
    });
  };
  const setImgLoaded = (loaded: boolean) => {
    setViewState((prev) => ({
      artNum: articleNumber,
      page: prev.artNum === articleNumber ? prev.page : startPage,
      zoom: prev.artNum === articleNumber ? prev.zoom : 1,
      loaded,
    }));
  };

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
      setViewState({
        artNum: articleNumber,
        page: clamped,
        zoom,
        loaded: false,
      });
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
      {/* One-line legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-[var(--surface-muted)]/60 px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="inline-block h-3 w-3 rounded-xs border-2 border-teal-700 bg-teal-500/25 dark:border-teal-300" />
          {t("pdf_legend_en")}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="inline-block h-3 w-3 rounded-xs border-2 border-amber-700 bg-amber-500/25 dark:border-amber-300" />
          {t("pdf_legend_am")}
        </span>
        <span className="font-semibold text-[var(--foreground)]">
          {t("pdf_legend_authoritative")}
        </span>
      </div>

      {/* Compact toolbar: page tabs + prev/next + zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {articlePages.length > 1 &&
            articlePages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => goPage(p)}
                className={`min-h-[34px] rounded-md border px-2 py-1 font-medium ${
                  currentPage === p
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                p.{p}
              </button>
            ))}
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => goPage(currentPage - 1)}
            aria-label={t("pdf_prev_page")}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            ←
          </button>
          <span className="px-1 font-mono text-[var(--muted)]">
            {currentPage}/{totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => goPage(currentPage + 1)}
            aria-label={t("pdf_next_page")}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            →
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t("pdf_zoom_out")}
            onClick={() =>
              setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
            }
            disabled={zoom <= 1}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            −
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
            aria-label={t("pdf_zoom_in")}
            onClick={() =>
              setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
            }
            disabled={zoom >= 2.5}
            className="min-h-[34px] rounded-md border border-[var(--border)] px-2.5 py-1 font-medium hover:bg-[var(--surface-muted)] disabled:opacity-40"
          >
            +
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
