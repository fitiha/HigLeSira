import fs from "node:fs";
import path from "node:path";
import { BM25Index } from "../src/lib/bm25.ts";
import type { Chunk } from "../src/lib/chunks.ts";
import type { EmbeddingsFile } from "../src/lib/embed.ts";
import { hybridSearch } from "../src/lib/hybrid.ts";
import { VectorIndex } from "../src/lib/vectorIndex.ts";

const CHUNKS_PATH = path.resolve(process.cwd(), "data/processed/chunks.json");
const EMBEDDINGS_PATH = path.resolve(
  process.cwd(),
  "data/processed/embeddings.json"
);

async function main(): Promise<void> {
  const query = process.argv.slice(2).join(" ").trim();
  if (!query) {
    console.error("Usage: node scripts/search-cli.ts <query>");
    process.exit(1);
  }

  const chunks = JSON.parse(fs.readFileSync(CHUNKS_PATH, "utf-8")) as Chunk[];
  const embeddings = JSON.parse(
    fs.readFileSync(EMBEDDINGS_PATH, "utf-8")
  ) as EmbeddingsFile;

  const bm25 = new BM25Index(chunks);
  const vectorIndex = new VectorIndex(chunks, embeddings);

  const results = await hybridSearch(query, bm25, vectorIndex, 5, 60);

  console.log(`Query: "${query}"`);
  console.log("\n[BM25 Top 5]");
  for (let i = 0; i < results.bm25Top.length; i++) {
    const r = results.bm25Top[i];
    console.log(
      `  ${i + 1}. Article ${r.article_number}: ${r.title} (score=${r.score.toFixed(4)})`
    );
  }

  console.log("\n[Vector Top 5]");
  for (let i = 0; i < results.vectorTop.length; i++) {
    const r = results.vectorTop[i];
    console.log(
      `  ${i + 1}. Article ${r.article_number}: ${r.title} (score=${r.score.toFixed(4)})`
    );
  }

  console.log("\n[Hybrid (RRF k=60) Top 5]");
  for (const r of results.hybridTop) {
    console.log(
      `  ${r.fused_rank}. Article ${r.article_number}: ${r.title} [bm25_rank=${r.bm25_rank}, vec_rank=${r.vector_rank}, rrf=${r.fused_score.toFixed(5)}]`
    );
  }
}

main().catch((err: unknown) => {
  console.error("Search CLI error:", err);
  process.exit(1);
});
