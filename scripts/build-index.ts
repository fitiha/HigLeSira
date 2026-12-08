import fs from "node:fs";
import path from "node:path";
import { buildChunksFromArticles, type Article } from "../src/lib/chunks.ts";

const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const CHUNKS_PATH = path.resolve(process.cwd(), "data/processed/chunks.json");

function main(): void {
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
}

main();
