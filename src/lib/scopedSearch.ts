import fs from "node:fs";
import path from "node:path";
import { assessApplicability, type ApplicabilityAssessment } from "./applicability.ts";
import { BM25Index } from "./bm25.ts";
import type { Chunk } from "./chunks.ts";
import type { EmbeddingsFile } from "./embed.ts";
import { expandQuery } from "./expand.ts";
import { hybridSearch, type SearchComparison } from "./hybrid.ts";
import type { UserProfile } from "./profile.ts";
import { routeProfileToChapters, type TopicRoute } from "./router.ts";
import { VectorIndex } from "./vectorIndex.ts";

const COVERAGE_QUESTION_RE =
  /\b(cover|covered|coverage|apply|applies|applicable|exclude|excluded|scope|housemaid|domestic|personal service|private service|managerial|independent contractor)\b/i;

export interface ScopedSearchResult extends SearchComparison {
  applicability: ApplicabilityAssessment;
  route: TopicRoute;
  chapters_used: string[];
  chapters_display: string[];
  included_coverage_articles: boolean;
  fallback_to_global: boolean;
  expanded_query: string;
  matched_synonyms: string[];
}

export interface ScopedSearchOptions {
  topK?: number;
  articlesPath?: string;
  chunksPath?: string;
  embeddingsPath?: string;
  synonymsPath?: string;
  bypassCache?: boolean;
}

export async function scopedSearch(
  profile: UserProfile,
  question: string,
  options: ScopedSearchOptions = {}
): Promise<ScopedSearchResult> {
  const topK = options.topK ?? 5;
  const articlesPath =
    options.articlesPath ?? path.resolve(process.cwd(), "data/processed/articles.json");
  const chunksPath =
    options.chunksPath ?? path.resolve(process.cwd(), "data/processed/chunks.json");
  const embeddingsPath =
    options.embeddingsPath ??
    path.resolve(process.cwd(), "data/processed/embeddings.json");

  const applicability = assessApplicability(profile, articlesPath);
  const route = await routeProfileToChapters(
    profile,
    question,
    articlesPath,
    options.bypassCache ?? false
  );
  const { expandedQuery, matchedTerms } = expandQuery(
    question,
    options.synonymsPath
  );

  const allChunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8")) as Chunk[];
  const allEmbeddings = JSON.parse(
    fs.readFileSync(embeddingsPath, "utf-8")
  ) as EmbeddingsFile;

  const isCoverageQuestion = COVERAGE_QUESTION_RE.test(question);
  const chapterSet = new Set(route.chapters);
  const fallbackToGlobal = chapterSet.size === 0;

  let scopedChunks: Chunk[];
  if (fallbackToGlobal) {
    scopedChunks = allChunks;
  } else {
    scopedChunks = allChunks.filter((c) => {
      if (c.chapter && chapterSet.has(c.chapter)) return true;
      if (isCoverageQuestion && (c.article_number === 2 || c.article_number === 3)) {
        return true;
      }
      return false;
    });
  }

  const scopedChunkIds = new Set(scopedChunks.map((c) => c.chunk_id));
  const scopedEmbeddings: EmbeddingsFile = {
    ...allEmbeddings,
    chunks: allEmbeddings.chunks.filter((e) => scopedChunkIds.has(e.chunk_id)),
  };

  const bm25 = new BM25Index(scopedChunks);
  const vectorIndex = new VectorIndex(scopedChunks, scopedEmbeddings);
  const comparison = await hybridSearch(
    expandedQuery,
    bm25,
    vectorIndex,
    topK,
    60,
    options.bypassCache ?? false
  );

  return {
    applicability,
    route,
    chapters_used: fallbackToGlobal
      ? ["ALL (global fallback)"]
      : route.chapters,
    chapters_display: fallbackToGlobal
      ? ["ALL (global fallback)"]
      : route.chapters_display,
    included_coverage_articles: isCoverageQuestion,
    fallback_to_global: fallbackToGlobal,
    expanded_query: expandedQuery,
    matched_synonyms: matchedTerms,
    ...comparison,
  };
}
