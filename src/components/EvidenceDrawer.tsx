"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
}

interface EvidenceDrawerProps {
  articleNumber: number | null;
  highlightSubArticle?: string;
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
  onClose,
}: EvidenceDrawerProps) {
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
        if (!res.ok) throw new Error(`Article ${articleNumber} not found.`);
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
              err instanceof Error ? err.message : "Failed to load article.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [articleNumber]);

  if (articleNumber === null) return null;

  const loading = fetched?.num !== articleNumber;
  const article = !loading ? fetched?.article ?? null : null;
  const error = !loading ? fetched?.error ?? null : null;

  const targetSub = extractSubNum(highlightSubArticle);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-end bg-black/40 backdrop-blur-[1px] md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={`Evidence for Article ${articleNumber}`}
      onClick={onClose}
    >
      <div
        className="w-full max-h-[82vh] overflow-y-auto rounded-t-2xl border-t border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl md:h-full md:max-h-full md:w-[480px] md:rounded-none md:border-l md:border-t-0 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Source Evidence · Article {articleNumber}
            </p>
            {article && (
              <h2 className="mt-1 text-lg font-bold text-[var(--foreground)]">
                {article.title}
              </h2>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evidence panel"
            className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
          >
            Close
          </button>
        </div>

        {loading && (
          <p className="mt-6 text-sm text-[var(--muted)]">Loading article text…</p>
        )}
        {error && (
          <p className="mt-6 text-sm text-rose-600 dark:text-rose-400">{error}</p>
        )}

        {article && !loading && (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--muted)] space-y-0.5">
              {article.part && <div>{article.part}</div>}
              {article.chapter_display && <div>{article.chapter_display}</div>}
            </div>

            {article.sub_articles.length > 0 ? (
              <div className="space-y-3">
                {article.sub_articles.map((sub) => {
                  const isHighlighted = targetSub === sub.number;
                  return (
                    <div
                      key={sub.number}
                      className={`rounded-lg border p-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isHighlighted
                          ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--foreground)]"
                          : "border-transparent bg-transparent text-[var(--foreground)]"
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
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                {article.text}
              </div>
            )}

            <div className="border-t border-[var(--border)] pt-3">
              <Link
                href={`/law/${article.article_number}`}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Open Article {article.article_number} in Law Explorer →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
