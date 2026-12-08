import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Chunk } from "./chunks.ts";
import { EMBEDDING_MODEL } from "./config.ts";
import { embedText } from "./gemini.ts";

export const EMBEDDING_DIMENSION = 768;

export interface EmbeddedChunkRecord {
  chunk_id: string;
  article_number: number;
  text_hash: string;
  vector: number[];
}

export interface EmbeddingsFile {
  model: string;
  dimension: number;
  updated_at: string;
  chunks: EmbeddedChunkRecord[];
}

export function hashText(text: string): string {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}

export function l2Normalize(vec: number[]): number[] {
  let normSq = 0;
  for (const v of vec) {
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return vec.slice();
  return vec.map((v) => v / norm);
}

export async function embedQuery(
  query: string,
  bypassCache = false
): Promise<number[]> {
  const raw = await embedText(query, {
    model: EMBEDDING_MODEL,
    taskType: "RETRIEVAL_QUERY",
    outputDimensionality: EMBEDDING_DIMENSION,
    bypassCache,
  });
  return l2Normalize(raw);
}

export async function embedDocument(
  text: string,
  title?: string
): Promise<number[]> {
  const raw = await embedText(text, {
    model: EMBEDDING_MODEL,
    taskType: "RETRIEVAL_DOCUMENT",
    outputDimensionality: EMBEDDING_DIMENSION,
    title,
  });
  return l2Normalize(raw);
}

export async function buildOrUpdateEmbeddings(
  chunks: Chunk[],
  embeddingsPath: string,
  onProgress?: (done: number, total: number, reused: number) => void
): Promise<EmbeddingsFile> {
  const existingById = new Map<string, EmbeddedChunkRecord>();

  if (fs.existsSync(embeddingsPath)) {
    try {
      const existing = JSON.parse(
        fs.readFileSync(embeddingsPath, "utf-8")
      ) as EmbeddingsFile;
      if (
        existing.model === EMBEDDING_MODEL &&
        existing.dimension === EMBEDDING_DIMENSION &&
        Array.isArray(existing.chunks)
      ) {
        for (const rec of existing.chunks) {
          existingById.set(rec.chunk_id, rec);
        }
      }
    } catch {
      // Ignore corrupt file and rebuild
    }
  }

  const records: EmbeddedChunkRecord[] = [];
  let reused = 0;
  let embedded = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const textHash = hashText(chunk.search_text);
    const prev = existingById.get(chunk.chunk_id);

    if (
      prev &&
      prev.text_hash === textHash &&
      Array.isArray(prev.vector) &&
      prev.vector.length === EMBEDDING_DIMENSION
    ) {
      records.push(prev);
      reused += 1;
    } else {
      const vector = await embedDocument(
        chunk.search_text,
        `Article ${chunk.article_number}: ${chunk.title}`
      );
      records.push({
        chunk_id: chunk.chunk_id,
        article_number: chunk.article_number,
        text_hash: textHash,
        vector,
      });
      embedded += 1;
    }

    if (onProgress && ((i + 1) % 25 === 0 || i + 1 === chunks.length)) {
      onProgress(i + 1, chunks.length, reused);
    }
  }

  const out: EmbeddingsFile = {
    model: EMBEDDING_MODEL,
    dimension: EMBEDDING_DIMENSION,
    updated_at: new Date().toISOString(),
    chunks: records,
  };

  fs.mkdirSync(path.dirname(embeddingsPath), { recursive: true });
  fs.writeFileSync(embeddingsPath, JSON.stringify(out), "utf-8");

  return out;
}
