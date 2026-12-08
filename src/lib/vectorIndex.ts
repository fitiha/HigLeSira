import fs from "node:fs";
import type { Chunk } from "./chunks.ts";
import { embedQuery, type EmbeddingsFile } from "./embed.ts";

export interface VectorRankedResult {
  chunk: Chunk;
  score: number;
  rank: number;
}

function dotProduct(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

export class VectorIndex {
  private readonly items: { chunk: Chunk; vector: number[] }[];

  constructor(chunks: Chunk[], embeddings: EmbeddingsFile) {
    const chunkById = new Map<string, Chunk>();
    for (const c of chunks) {
      chunkById.set(c.chunk_id, c);
    }

    this.items = [];
    for (const rec of embeddings.chunks) {
      const chunk = chunkById.get(rec.chunk_id);
      if (chunk && Array.isArray(rec.vector)) {
        this.items.push({ chunk, vector: rec.vector });
      }
    }
  }

  static fromFiles(chunksPath: string, embeddingsPath: string): VectorIndex {
    const chunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8")) as Chunk[];
    const embeddings = JSON.parse(
      fs.readFileSync(embeddingsPath, "utf-8")
    ) as EmbeddingsFile;
    return new VectorIndex(chunks, embeddings);
  }

  searchByVector(queryVector: number[]): VectorRankedResult[] {
    const scored = this.items.map((item) => ({
      chunk: item.chunk,
      score: dotProduct(queryVector, item.vector),
    }));

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.chunk.article_number - b.chunk.article_number;
    });

    return scored.map((item, idx) => ({
      chunk: item.chunk,
      score: item.score,
      rank: idx + 1,
    }));
  }

  async search(
    query: string,
    bypassCache = false
  ): Promise<VectorRankedResult[]> {
    const queryVec = await embedQuery(query, bypassCache);
    return this.searchByVector(queryVec);
  }
}
