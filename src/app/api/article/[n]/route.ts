import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type { Article } from "@/lib/chunks";
import { getArticleLocations } from "@/lib/locations";
import { formatChapterDisplay } from "@/lib/router";

export async function GET(
  _request: Request,
  context: { params: Promise<{ n: string }> }
) {
  const { n } = await context.params;
  const articleNum = Number(n);
  if (!Number.isInteger(articleNum) || articleNum < 1) {
    return NextResponse.json(
      { error: "Invalid article number." },
      { status: 400 }
    );
  }

  const articlesPath = path.resolve(
    process.cwd(),
    "data/processed/articles.json"
  );
  const articles = JSON.parse(
    fs.readFileSync(articlesPath, "utf-8")
  ) as Article[];
  const article = articles.find((a) => a.article_number === articleNum);

  if (!article) {
    return NextResponse.json(
      { error: `Article ${articleNum} not found.` },
      { status: 404 }
    );
  }

  const locations = getArticleLocations(articleNum);

  return NextResponse.json({
    ...article,
    chapter_display: article.chapter
      ? formatChapterDisplay(article.chapter)
      : null,
    locations,
  });
}
