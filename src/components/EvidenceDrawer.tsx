"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PdfPageViewer } from "@/components/PdfPageViewer";
import { useT } from "@/i18n/context";
import type { PageDimension, PdfRegion } from "@/lib/locations";

interface SubArticle {
  number: string;
  text: string;
}

interface ArticleDetail {
  article_number: number;
  title: string;
  part: string | null;
  chapter: string | null;
  chapter_display: string | null;
  text: string;
  sub_articles: SubArticle[];
  locations?: {
    regions: PdfRegion[];
    pages: Record<string, PageDimension>;
    totalPages: number;
  };
}

interface EvidenceDrawerProps {
  articleNumber: number | null;
  highlightSubArticle?: string;
  initialTab?: "text" | "official";
  onClose: () => void;
}

function extractSubNum(ref?: string): string | null {
  if (!ref) return null;
  const m = ref.match(/\d+/);
  return m ? m[0] : null;
}

export function EvidenceDrawer({
  articleNumber,
  highlightSubArticle,
  initialTab = "text",
  onClose,
}: EvidenceDrawerProps) {
  const { t } = useT();
  const [tab, setTab] = useState<"text" | "official">(initialTab);
  const [fetched, setFetched] = useState<{
    num: number;
    article: ArticleDetail | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [articleNumber, initialTab]);

  useEffect(() => {
    if (articleNumber === null) return;
    let cancelled = false;
    fetch(`/api/article/${articleNumber}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("not_found");
        return (await res.json()) as ArticleDetail;
      })
      .then((data) => {
        if (!cancelled) {
          setFetched({ num: articleNumber, article: data, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFetched({
            num: articleNumber,
            article: null,
            error:
              err instanceof Error && err.message === "not_found"
                ? t("evidence_not_found", { article: articleNumber })
                : t("evidence_failed"),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [articleNumber, t]);

  if (articleNumber === null) return null;

  const loading = fetched?.num !== articleNumber;
  const article = !loading ? fetched?.article ?? null : null;
  const error = !loading ? fetched?.error ?? null : null;

  const targetSub = extractSubNum(highlightSubArticle);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-end bg-black/45 backdrop-blur-[1px] md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={t("evidence_eyebrow", { article: articleNumber })}
      onClick={onClose}
    >
      <div
        className="w-full max-h-[84vh] overflow-y-auto rounded-t-2xl border-t border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl md:h-full md:max-h-full md:w-[500px] md:rounded-none md:border-l md:border-t-0 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {t("evidence_eyebrow", { article: articleNumber })}
            </p>
            {article && (
              <h2
                lang="en"
                className="text-lg font-bold text-[var(--foreground)]"
              >
                {article.title}
              </h2>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("evidence_close")}
            className="min-h-[36px] rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {t("evidence_close")}
          </button>
        </div>

        <p className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 text-xs text-[var(--muted)]">
          {t("law_text_english_note")}
        </p>

        {loading && (
          <div className="mt-6 space-y-3" aria-busy="true" aria-label={t("evidence_loading")}>
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--surface-muted)]" />
            <div className="h-20 w-full animate-pulse rounded-lg bg-[var(--surface-muted)]" />
            <div className="h-20 w-full animate-pulse rounded-lg bg-[var(--surface-muted)]" />
          </div>
        )}
        {error && (
          <p className="mt-6 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        {article && !loading && (
          <div className="mt-4 space-y-4">
            {/* Tabs: English text | Show in the official law */}
            <div
              role="tablist"
              className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "text"}
                onClick={() => setTab("text")}
                className={`min-h-[34px] rounded-md px-3 py-1 font-semibold transition-colors ${
                  tab === "text"
                    ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {t("evidence_tab_text")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "official"}
                onClick={() => setTab("official")}
                className={`min-h-[34px] rounded-md px-3 py-1 font-semibold transition-colors ${
                  tab === "official"
                    ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {t("evidence_tab_official")}
              </button>
            </div>

            {tab === "official" && article.locations ? (
              <PdfPageViewer
                articleNumber={article.article_number}
                regions={article.locations.regions}
                pages={article.locations.pages}
                totalPages={article.locations.totalPages}
              />
            ) : (
              <>
                <div
                  lang="en"
                  className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--muted)] space-y-0.5"
                >
                  {article.part && <div>{article.part}</div>}
                  {article.chapter_display && <div>{article.chapter_display}</div>}
                </div>

                {article.sub_articles.length > 0 ? (
                  <div lang="en" className="space-y-3">
                    {article.sub_articles.map((sub) => {
                      const isHighlighted = targetSub === sub.number;
                      return (
                        <div
                          key={sub.number}
                          className={`rounded-lg border p-3.5 text-sm leading-relaxed whitespace-pre-wrap transition-colors ${
                            isHighlighted
                              ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                              : "border-[var(--border)]/60 bg-transparent text-[var(--foreground)]"
                          }`}
                        >
                          <span className="font-semibold text-[var(--accent)]">
                            {sub.number}/{" "}
                          </span>
                          {sub.text}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    lang="en"
                    className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]"
                  >
                    {article.text}
                  </div>
                )}
              </>
            )}

            <div className="border-t border-[var(--border)] pt-3">
              <Link
                href={`/law/${article.article_number}`}
                className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--accent)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
              >
                {t("evidence_open_explorer", {
                  article: article.article_number,
                })}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
