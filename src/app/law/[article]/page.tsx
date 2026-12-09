import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleDetailClient } from "@/components/ArticleDetailClient";
import type { Article } from "@/lib/chunks";
import { getArticleLocations } from "@/lib/locations";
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
  const locations = getArticleLocations(num);

  return (
    <ArticleDetailClient
      article={article}
      chapterDisplay={chapterDisplay}
      locations={locations}
    />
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
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-[var(--surface-muted)]" />
          <div className="h-64 w-full animate-pulse rounded-xl bg-[var(--surface-muted)]" />
        </div>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}
