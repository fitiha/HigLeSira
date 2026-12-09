"use client";

import Link from "next/link";
import { useState } from "react";
import { PdfPageViewer } from "@/components/PdfPageViewer";
import { useT } from "@/i18n/context";
import type { Article } from "@/lib/chunks";
import type { PageDimension, PdfRegion } from "@/lib/locations";

export function ArticleDetailClient({
  article,
  chapterDisplay,
  locations,
}: {
  article: Article;
  chapterDisplay: string | null;
  locations: {
    regions: PdfRegion[];
    pages: Record<string, PageDimension>;
    totalPages: number;
  };
}) {
  const { t } = useT();
  const [tab, setTab] = useState<"text" | "official">("text");
  const num = article.article_number;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
        <Link
          href="/law"
          className="inline-flex min-h-[36px] items-center font-semibold text-[var(--accent)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
        >
          {t("law_back_to_explorer")}
        </Link>
        <div className="flex items-center gap-2" lang="en">
          {num > 1 && (
            <Link
              href={`/law/${num - 1}`}
              className="inline-flex min-h-[36px] items-center rounded-md border border-[var(--border)] px-3 py-1 hover:bg-[var(--surface-muted)]"
            >
              ← Art. {num - 1}
            </Link>
          )}
          {num < 193 && (
            <Link
              href={`/law/${num + 1}`}
              className="inline-flex min-h-[36px] items-center rounded-md border border-[var(--border)] px-3 py-1 hover:bg-[var(--surface-muted)]"
            >
              Art. {num + 1} →
            </Link>
          )}
        </div>
      </div>

      <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3.5 py-2 text-xs text-[var(--muted)]">
        {t("law_text_english_note")}
      </p>

      <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <header lang="en" className="border-b border-[var(--border)] pb-4 space-y-1">
          <p className="font-mono text-xs font-semibold text-[var(--accent)]">
            Labour Proclamation No. 1156/2019 · Article {article.article_number}
          </p>
          <h1 className="text-2xl font-bold">{article.title}</h1>
          <p className="text-xs text-[var(--muted)]">
            {[article.part, chapterDisplay].filter(Boolean).join(" · ")}
          </p>
        </header>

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

        {tab === "official" ? (
          <PdfPageViewer
            articleNumber={article.article_number}
            regions={locations.regions}
            pages={locations.pages}
            totalPages={locations.totalPages}
          />
        ) : article.sub_articles.length > 0 ? (
          <div lang="en" className="space-y-3">
            {article.sub_articles.map((sub) => (
              <div
                key={sub.number}
                className="rounded-lg bg-[var(--surface-muted)]/60 p-3.5 text-sm leading-relaxed whitespace-pre-wrap"
              >
                <span className="font-semibold text-[var(--accent)]">
                  {sub.number}/{" "}
                </span>
                {sub.text}
              </div>
            ))}
          </div>
        ) : (
          <div lang="en" className="whitespace-pre-wrap text-sm leading-relaxed">
            {article.text}
          </div>
        )}
      </article>
    </div>
  );
}
