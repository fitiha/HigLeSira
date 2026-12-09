"use client";

import Link from "next/link";
import { useT } from "@/i18n/context";
import type { Article } from "@/lib/chunks";

export function ArticleDetailClient({
  article,
  chapterDisplay,
}: {
  article: Article;
  chapterDisplay: string | null;
}) {
  const { t } = useT();
  const num = article.article_number;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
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

      <article
        lang="en"
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
      >
        <header className="border-b border-[var(--border)] pb-4 space-y-1">
          <p className="font-mono text-xs font-semibold text-[var(--accent)]">
            Labour Proclamation No. 1156/2019 · Article {article.article_number}
          </p>
          <h1 className="text-2xl font-bold">{article.title}</h1>
          <p className="text-xs text-[var(--muted)]">
            {[article.part, chapterDisplay].filter(Boolean).join(" · ")}
          </p>
        </header>

        {article.sub_articles.length > 0 ? (
          <div className="space-y-3">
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
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {article.text}
          </div>
        )}
      </article>
    </div>
  );
}
