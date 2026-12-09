import fs from "node:fs";
import path from "node:path";
import type { Article } from "@/lib/chunks";
import { formatChapterDisplay } from "@/lib/router";

export interface RelatedArticleItem {
  article_number: number;
  title: string;
  chapter_display: string | null;
  reason: string;
}

export function computeRelatedArticles(
  seedArticles: number[],
  chapterFilter?: string | null,
  limit = 4
): RelatedArticleItem[] {
  const articlesPath = path.resolve(
    process.cwd(),
    "data/processed/articles.json"
  );
  const articles = JSON.parse(
    fs.readFileSync(articlesPath, "utf-8")
  ) as Article[];
  const byNum = new Map(articles.map((a) => [a.article_number, a]));
  const seedSet = new Set(seedArticles);
  const related: RelatedArticleItem[] = [];
  const added = new Set<number>();

  // 1. Cross-references ("in accordance with Article N", "under Article N", etc.)
  for (const num of seedArticles) {
    const art = byNum.get(num);
    if (!art) continue;
    for (const m of art.text.matchAll(/\bArticle\s+(\d{1,3})\b/gi)) {
      const refNum = Number(m[1]);
      if (
        refNum >= 1 &&
        refNum <= 193 &&
        !seedSet.has(refNum) &&
        !added.has(refNum)
      ) {
        const refArt = byNum.get(refNum);
        if (refArt) {
          added.add(refNum);
          related.push({
            article_number: refNum,
            title: refArt.title,
            chapter_display: refArt.chapter
              ? formatChapterDisplay(refArt.chapter)
              : null,
            reason: `Referenced in Art. ${num}`,
          });
          if (related.length >= limit) return related;
        }
      }
    }
  }

  // 2. Same-chapter neighbours
  const targetChapters = new Set<string>();
  if (chapterFilter) targetChapters.add(chapterFilter);
  for (const num of seedArticles) {
    const ch = byNum.get(num)?.chapter;
    if (ch) targetChapters.add(ch);
  }

  for (const art of articles) {
    if (
      art.chapter &&
      (targetChapters.has(art.chapter) ||
        targetChapters.has(formatChapterDisplay(art.chapter))) &&
      !seedSet.has(art.article_number) &&
      !added.has(art.article_number)
    ) {
      added.add(art.article_number);
      related.push({
        article_number: art.article_number,
        title: art.title,
        chapter_display: formatChapterDisplay(art.chapter),
        reason: `Same chapter (${formatChapterDisplay(art.chapter)})`,
      });
      if (related.length >= limit) return related;
    }
  }

  return related;
}
