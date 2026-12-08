import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { BM25Index } from "@/lib/bm25";
import type { Article, Chunk } from "@/lib/chunks";
import type { EmbeddingsFile } from "@/lib/embed";
import { hybridSearch } from "@/lib/hybrid";
import { formatChapterDisplay } from "@/lib/router";
import { VectorIndex } from "@/lib/vectorIndex";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    const mode = (searchParams.get("mode") ?? "hybrid").toLowerCase();
    const partFilter = searchParams.get("part") ?? "";
    const chapterFilter = searchParams.get("chapter") ?? "";

    const articlesPath = path.resolve(
      process.cwd(),
      "data/processed/articles.json"
    );
    const articles = JSON.parse(
      fs.readFileSync(articlesPath, "utf-8")
    ) as Article[];

    if (!q) {
      const filtered = articles
        .filter((a) => (!partFilter || a.part === partFilter))
        .filter((a) => (!chapterFilter || a.chapter === chapterFilter))
        .map((a) => ({
          article_number: a.article_number,
          title: a.title,
          part: a.part,
          chapter: a.chapter,
          chapter_display: a.chapter ? formatChapterDisplay(a.chapter) : null,
          sub_articles_count: a.sub_articles.length,
        }));
      return NextResponse.json({ mode: "browse", results: filtered });
    }

    const chunksPath = path.resolve(process.cwd(), "data/processed/chunks.json");
    const embeddingsPath = path.resolve(
      process.cwd(),
      "data/processed/embeddings.json"
    );
    const chunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8")) as Chunk[];
    const filteredChunks = chunks
      .filter((c) => (!partFilter || c.part === partFilter))
      .filter((c) => (!chapterFilter || c.chapter === chapterFilter));

    const bm25 = new BM25Index(filteredChunks);

    if (mode === "keyword" || mode === "bm25") {
      const seen = new Set<number>();
      const results = [];
      for (const r of bm25.search(q)) {
        if (seen.has(r.chunk.article_number)) continue;
        seen.add(r.chunk.article_number);
        results.push({
          article_number: r.chunk.article_number,
          title: r.chunk.title,
          part: r.chunk.part,
          chapter: r.chunk.chapter,
          chapter_display: r.chunk.chapter
            ? formatChapterDisplay(r.chunk.chapter)
            : null,
          score: r.score,
          snippet: r.chunk.display_text.slice(0, 220),
        });
        if (results.length >= 15) break;
      }
      return NextResponse.json({ mode: "keyword", results });
    }

    const embeddings = JSON.parse(
      fs.readFileSync(embeddingsPath, "utf-8")
    ) as EmbeddingsFile;
    const chunkIds = new Set(filteredChunks.map((c) => c.chunk_id));
    const scopedEmbeddings: EmbeddingsFile = {
      ...embeddings,
      chunks: embeddings.chunks.filter((e) => chunkIds.has(e.chunk_id)),
    };
    const vectorIndex = new VectorIndex(filteredChunks, scopedEmbeddings);

    if (mode === "vector" || mode === "meaning") {
      const ranked = await vectorIndex.search(q, true);
      const seen = new Set<number>();
      const results = [];
      for (const r of ranked) {
        if (seen.has(r.chunk.article_number)) continue;
        seen.add(r.chunk.article_number);
        results.push({
          article_number: r.chunk.article_number,
          title: r.chunk.title,
          part: r.chunk.part,
          chapter: r.chunk.chapter,
          chapter_display: r.chunk.chapter
            ? formatChapterDisplay(r.chunk.chapter)
            : null,
          score: r.score,
          snippet: r.chunk.display_text.slice(0, 220),
        });
        if (results.length >= 15) break;
      }
      return NextResponse.json({ mode: "vector", results });
    }

    const hyb = await hybridSearch(q, bm25, vectorIndex, 15, 60, true);
    const results = hyb.hybridTop.map((r) => ({
      article_number: r.article_number,
      title: r.title,
      part: r.chunk.part,
      chapter: r.chunk.chapter,
      chapter_display: r.chunk.chapter
        ? formatChapterDisplay(r.chunk.chapter)
        : null,
      score: r.fused_score,
      bm25_rank: r.bm25_rank,
      vector_rank: r.vector_rank,
      snippet: r.chunk.display_text.slice(0, 220),
    }));
    return NextResponse.json({ mode: "hybrid", results });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
      return NextResponse.json(
        {
          error:
            "Search rate limit reached. Try keyword search or wait a few seconds and retry.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Search could not be completed. Please try again." },
      { status: 500 }
    );
  }
}
