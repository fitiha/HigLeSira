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
  const tabKey = `${articleNumber}-${initialTab}`;
  const [tabState, setTabState] = useState<{
    key: string;
    tab: "text" | "official";
  }>({ key: tabKey, tab: initialTab });
  const tab = tabState.key === tabKey ? tabState.tab : initialTab;
  const setTab = (next: "text" | "official") =>
    setTabState({ key: tabKey, tab: next });
  const [fetched, setFetched] = useState<{
    num: number;
    article: ArticleDetail | null;
    error: string | null;
  } | null>(null);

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
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[var(--accent)]">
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
            className="min-h-[40px] rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
          >
            {t("evidence_close")}
          </button>
        </div>

        {loading && (
          <div className="mt-6 space-y-3" aria-busy="true" aria-label={t("evidence_loading")}>
            <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--surface-muted)]" />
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setTab(tab === "official" ? "text" : "official")}
                className="min-h-[40px] rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/20"
              >
                {tab === "official"
                  ? t("evidence_show_text")
                  : t("evidence_show_pdf")}
              </button>
              <Link
                href={`/law/${article.article_number}`}
                className="text-xs font-medium text-[var(--muted)] underline hover:text-[var(--foreground)]"
              >
                {t("evidence_open_explorer", {
                  article: article.article_number,
                })}
              </Link>
            </div>

            {tab === "official" && article.locations ? (
              <PdfPageViewer
                articleNumber={article.article_number}
                regions={article.locations.regions}
                pages={article.locations.pages}
                totalPages={article.locations.totalPages}
              />
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[var(--muted)]">
                  {t("law_text_english_note")}
                </p>

                {article.sub_articles.length > 0 ? (
                  <div lang="en" className="space-y-2.5">
                    {article.sub_articles.map((sub) => {
                      const isHighlighted = targetSub === sub.number;
                      return (
                        <div
                          key={sub.number}
                          className={`rounded-lg p-3 text-sm leading-relaxed whitespace-pre-wrap ${
                            isHighlighted
                              ? "border border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                              : "bg-[var(--surface-muted)]/50 text-[var(--foreground)]"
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
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
