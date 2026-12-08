import type { BM25Index } from "./bm25.ts";
import type { Chunk } from "./chunks.ts";
import type { VectorIndex } from "./vectorIndex.ts";

export interface HybridSearchResult {
  chunk: Chunk;
  article_number: number;
  title: string;
  bm25_rank: number;
  bm25_score: number;
  vector_rank: number;
  vector_score: number;
  fused_score: number;
  fused_rank: number;
}

export interface SearchComparison {
  bm25Top: { article_number: number; title: string; score: number; rank: number; chunk: Chunk }[];
  vectorTop: { article_number: number; title: string; score: number; rank: number; chunk: Chunk }[];
  hybridTop: HybridSearchResult[];
}

function mergeByArticle<T extends { chunk: Chunk }>(
  ranked: T[],
  topK: number
): T[] {
  const seenArticles = new Set<number>();
  const out: T[] = [];
  for (const item of ranked) {
    if (seenArticles.has(item.chunk.article_number)) continue;
    seenArticles.add(item.chunk.article_number);
    out.push(item);
    if (out.length >= topK) break;
  }
  return out;
}

/**
 * Combine BM25 and vector ranks using Reciprocal Rank Fusion (k = 60),
 * merging chunks belonging to the same article by keeping the highest-ranked chunk.
 */
export async function hybridSearch(
  query: string,
  bm25Index: BM25Index,
  vectorIndex: VectorIndex,
  topK = 5,
  rrfK = 60,
  bypassCache = false
): Promise<SearchComparison> {
  const bm25Ranked = bm25Index.search(query);
  const vectorRanked = await vectorIndex.search(query, bypassCache);

  const bm25ById = new Map(bm25Ranked.map((r) => [r.chunk.chunk_id, r]));
  const vectorById = new Map(vectorRanked.map((r) => [r.chunk.chunk_id, r]));

  const fusedAll: Omit<HybridSearchResult, "fused_rank">[] = [];
  for (const [chunkId, bm] of bm25ById.entries()) {
    const vec = vectorById.get(chunkId);
    if (!vec) continue;

    const fusedScore = 1 / (rrfK + bm.rank) + 1 / (rrfK + vec.rank);
    fusedAll.push({
      chunk: bm.chunk,
      article_number: bm.chunk.article_number,
      title: bm.chunk.title,
      bm25_rank: bm.rank,
      bm25_score: bm.score,
      vector_rank: vec.rank,
      vector_score: vec.score,
      fused_score: fusedScore,
    });
  }

  fusedAll.sort((a, b) => {
    if (b.fused_score !== a.fused_score) return b.fused_score - a.fused_score;
    return a.article_number - b.article_number;
  });

  const mergedHybrid = mergeByArticle(fusedAll, topK).map((item, idx) => ({
    ...item,
    fused_rank: idx + 1,
  }));

  const bm25Top = mergeByArticle(bm25Ranked, topK).map((r) => ({
    article_number: r.chunk.article_number,
    title: r.chunk.title,
    score: r.score,
    rank: r.rank,
    chunk: r.chunk,
  }));

  const vectorTop = mergeByArticle(vectorRanked, topK).map((r) => ({
    article_number: r.chunk.article_number,
    title: r.chunk.title,
    score: r.score,
    rank: r.rank,
    chunk: r.chunk,
  }));

  return {
    bm25Top,
    vectorTop,
    hybridTop: mergedHybrid,
  };
}
