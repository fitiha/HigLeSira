import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Article } from "@/lib/chunks";
import { formatChapterDisplay } from "@/lib/router";

async function ArticleContent({
  params,
}: {
  params: Promise<{ article: string }>;
}) {
  const { article: rawParam } = await params;
  const num = Number(rawParam);
  if (!Number.isInteger(num) || num < 1) {
    notFound();
  }

  const articlesPath = path.resolve(
    process.cwd(),
    "data/processed/articles.json"
  );
  const articles = JSON.parse(
    fs.readFileSync(articlesPath, "utf-8")
  ) as Article[];
  const article = articles.find((a) => a.article_number === num);
  if (!article) {
    notFound();
  }

  const chapterDisplay = article.chapter
    ? formatChapterDisplay(article.chapter)
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex items-center justify-between gap-4 text-xs">
        <Link
          href="/law"
          className="font-semibold text-[var(--accent)] hover:underline"
        >
          ← Back to Law Explorer
        </Link>
        <div className="flex items-center gap-3">
          {num > 1 && (
            <Link
              href={`/law/${num - 1}`}
              className="rounded-md border border-[var(--border)] px-2.5 py-1 hover:bg-[var(--surface-muted)]"
            >
              ← Art. {num - 1}
            </Link>
          )}
          {num < 193 && (
            <Link
              href={`/law/${num + 1}`}
              className="rounded-md border border-[var(--border)] px-2.5 py-1 hover:bg-[var(--surface-muted)]"
            >
              Art. {num + 1} →
            </Link>
          )}
        </div>
      </div>

      <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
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

export default function ArticleDetailPage({
  params,
}: {
  params: Promise<{ article: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 text-sm text-[var(--muted)]">
          Loading article…
        </div>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}
