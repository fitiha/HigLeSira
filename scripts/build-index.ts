import fs from "node:fs";
import path from "node:path";
import { buildChunksFromArticles, type Article } from "../src/lib/chunks.ts";
import { buildOrUpdateEmbeddings } from "../src/lib/embed.ts";

const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const CHUNKS_PATH = path.resolve(process.cwd(), "data/processed/chunks.json");
const EMBEDDINGS_PATH = path.resolve(
  process.cwd(),
  "data/processed/embeddings.json"
);

async function main(): Promise<void> {
  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];

  const chunks = buildChunksFromArticles(articles);
  fs.writeFileSync(CHUNKS_PATH, JSON.stringify(chunks, null, 2) + "\n", "utf-8");

  const splitArticles = new Set(
    chunks.filter((c) => c.sub_article_range !== null).map((c) => c.article_number)
  );
  console.log(
    `Built ${chunks.length} chunks from ${articles.length} articles (${splitArticles.size} articles split by sub-articles) -> ${CHUNKS_PATH}`
  );

  const embeddings = await buildOrUpdateEmbeddings(
    chunks,
    EMBEDDINGS_PATH,
    (done, total, reused) => {
      console.log(`Embeddings progress: ${done}/${total} (reused: ${reused})`);
    }
  );
  console.log(
    `Saved ${embeddings.chunks.length} embeddings (${embeddings.model}, dim=${embeddings.dimension}) -> ${EMBEDDINGS_PATH}`
  );
}

main().catch((err: unknown) => {
  console.error("Failed to build index:", err);
  process.exit(1);
});
