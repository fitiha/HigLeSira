import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { BM25Index } from "@/lib/bm25";
import type { Article, Chunk } from "@/lib/chunks";
import type { EmbeddingsFile } from "@/lib/embed";
import { expandQuery } from "@/lib/expand";
import { hybridSearch } from "@/lib/hybrid";
import { getArticlePageNumbers } from "@/lib/locations";
import { formatChapterDisplay } from "@/lib/router";
import { VectorIndex } from "@/lib/vectorIndex";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    if (!q) {
      return NextResponse.json(
        { error: "Please provide a search query (?q=...)." },
        { status: 400 }
      );
    }

    const { expandedQuery } = expandQuery(q);

    const articlesPath = path.resolve(
      process.cwd(),
      "data/processed/articles.json"
    );
    const chunksPath = path.resolve(process.cwd(), "data/processed/chunks.json");
    const embeddingsPath = path.resolve(
      process.cwd(),
      "data/processed/embeddings.json"
    );

    const articles = JSON.parse(
      fs.readFileSync(articlesPath, "utf-8")
    ) as Article[];
    const articleMap = new Map<number, Article>(
      articles.map((a) => [a.article_number, a])
    );

    const chunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8")) as Chunk[];
    const embeddings = JSON.parse(
      fs.readFileSync(embeddingsPath, "utf-8")
    ) as EmbeddingsFile;

    const bm25 = new BM25Index(chunks);
    const vectorIndex = new VectorIndex(chunks, embeddings);

    // Privacy: bypass disk cache for user query embeddings; never log query text.
    const hyb = await hybridSearch(expandedQuery, bm25, vectorIndex, 5, 60, true);

    const results = hyb.hybridTop.map((h) => {
      const art = articleMap.get(h.article_number);
      const rawText = art?.text ?? h.chunk.display_text;
      return {
        article_number: h.article_number,
        title: h.title,
        chapter_display: h.chunk.chapter
          ? formatChapterDisplay(h.chunk.chapter)
          : null,
        snippet: rawText.slice(0, 220).replace(/\s+/g, " ").trim(),
        pages: getArticlePageNumbers(h.article_number),
      };
    });

    return NextResponse.json({ results });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
      return NextResponse.json(
        {
          error:
            "The Gemini free-tier rate limit was reached. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Lookup failed. Please try again." },
      { status: 500 }
    );
  }
}
