import type { Chunk } from "./chunks.ts";

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "by", "can",
  "could", "did", "do", "does", "for", "from", "had", "has", "have", "he",
  "her", "his", "how", "i", "if", "in", "into", "is", "it", "its", "may",
  "me", "might", "must", "my", "no", "not", "of", "on", "or", "our", "shall",
  "she", "should", "so", "such", "than", "that", "the", "their", "them",
  "then", "there", "these", "they", "this", "those", "to", "under", "was",
  "we", "were", "what", "when", "where", "which", "who", "will", "with",
  "would", "you", "your",
]);

/**
 * Light English stemmer suitable for legal/labour-law terms.
 */
export function lightStem(word: string): string {
  if (word.length <= 3) return word;

  if (word.endsWith("ies") && word.length > 4) {
    return word.slice(0, -3) + "y";
  }
  if (word.endsWith("ied") && word.length > 4) {
    return word.slice(0, -3) + "y";
  }
  if (word.endsWith("ing") && word.length > 5) {
    return word.slice(0, -3);
  }
  if (word.endsWith("ed") && word.length > 4) {
    return word.slice(0, -2);
  }
  if (word.endsWith("es") && word.length > 4) {
    return word.slice(0, -2);
  }
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

export function tokenize(text: string): string[] {
  const rawTokens = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const tokens: string[] = [];
  for (const tok of rawTokens) {
    if (STOPWORDS.has(tok)) continue;
    tokens.push(lightStem(tok));
  }
  return tokens;
}

export interface BM25RankedResult {
  chunk: Chunk;
  score: number;
  rank: number;
}

export class BM25Index {
  private readonly k1: number;
  private readonly b: number;
  private readonly chunks: Chunk[];
  private readonly docLengths: number[];
  private readonly avgDocLength: number;
  private readonly docTermFreqs: Map<string, number>[];
  private readonly idf: Map<string, number>;

  constructor(chunks: Chunk[], k1 = 1.5, b = 0.75) {
    this.k1 = k1;
    this.b = b;
    this.chunks = chunks;
    this.docLengths = [];
    this.docTermFreqs = [];
    const df = new Map<string, number>();

    let totalLength = 0;
    for (const chunk of chunks) {
      const tokens = tokenize(chunk.search_text);
      this.docLengths.push(tokens.length);
      totalLength += tokens.length;

      const tf = new Map<string, number>();
      for (const tok of tokens) {
        tf.set(tok, (tf.get(tok) ?? 0) + 1);
      }
      this.docTermFreqs.push(tf);

      for (const term of tf.keys()) {
        df.set(term, (df.get(term) ?? 0) + 1);
      }
    }

    this.avgDocLength = chunks.length > 0 ? totalLength / chunks.length : 1;
    this.idf = new Map<string, number>();
    const N = chunks.length;
    for (const [term, docFreq] of df.entries()) {
      const val = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
      this.idf.set(term, val);
    }
  }

  search(query: string): BM25RankedResult[] {
    const queryTokens = tokenize(query);
    const scored: { chunk: Chunk; score: number }[] = [];

    for (let i = 0; i < this.chunks.length; i++) {
      const tfMap = this.docTermFreqs[i];
      const dl = this.docLengths[i];
      let score = 0;

      for (const q of queryTokens) {
        const tf = tfMap.get(q) ?? 0;
        if (tf === 0) continue;
        const idf = this.idf.get(q) ?? 0;
        const denom = tf + this.k1 * (1 - this.b + this.b * (dl / this.avgDocLength));
        score += idf * ((tf * (this.k1 + 1)) / denom);
      }

      scored.push({ chunk: this.chunks[i], score });
    }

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
}
