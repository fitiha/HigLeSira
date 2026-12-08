import fs from "node:fs";
import path from "node:path";
import type { Article } from "./chunks.ts";

export interface KeyPointItem {
  claim: string;
  article: number;
  sub_article?: string;
  quote: string;
}

export interface ChecklistItem {
  item: string;
  article?: number | null;
}

export interface DeadlineItem {
  text: string;
  article: number;
}

export interface GeneratedAnswer {
  applies: "yes" | "no" | "unclear";
  summary: string;
  key_points: KeyPointItem[];
  checklist: ChecklistItem[];
  deadlines: DeadlineItem[];
  who_to_approach: string[];
  confidence: "low" | "medium" | "high";
  cannot_answer: boolean;
}

export interface CitationCheckDetail {
  kind: "key_point" | "checklist" | "deadline";
  index: number;
  article: number;
  sub_article?: string;
  passed: boolean;
  article_exists: boolean;
  sub_article_exists: boolean | null;
  in_allowed_context: boolean | null;
  quote_found: boolean | null;
  is_fabricated: boolean;
  is_unsupported_context: boolean;
  reasons: string[];
}

export interface VerifierReport {
  total_citations: number;
  passed_citations: number;
  failed_citations: number;
  fabricated_citations: number;
  unsupported_context_citations: number;
  non_legal_items: number;
  removed_count: number;
  details: CitationCheckDetail[];
}

export function normalizeForQuoteMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function segmentAppearsInArticle(normSeg: string, normA: string): boolean {
  if (normA.includes(normSeg)) return true;

  const qWords = normSeg.split(" ");
  const aWords = normA.split(" ");
  if (qWords.length < 4 || aWords.length < qWords.length) return false;

  const maxEdits = Math.min(3, Math.max(1, Math.floor(normSeg.length * 0.04)));
  const firstWord = qWords[0];
  const secondWord = qWords[1];

  for (let i = 0; i <= aWords.length - qWords.length; i++) {
    if (aWords[i] !== firstWord && aWords[i + 1] !== secondWord) continue;
    const windowStr = aWords.slice(i, i + qWords.length).join(" ");
    if (Math.abs(windowStr.length - normSeg.length) > maxEdits) continue;
    if (levenshtein(normSeg, windowStr) <= maxEdits) {
      return true;
    }
  }
  return false;
}

/**
 * Split quote on ellipsis ("...", "…") and bracketed edits ("[the worker]"),
 * requiring every segment of 4+ words to appear verbatim in `articleText`
 * (after whitespace, quote-mark, and punctuation normalization).
 * Rejects paraphrases and short (<4 word) fragments.
 */
export function quoteAppearsInArticle(
  quote: string,
  articleText: string
): boolean {
  const rawSegments = quote.split(/\.\.\.|…|\[[^\]]*\]/g);
  const normA = normalizeForQuoteMatch(articleText);

  const longSegments = rawSegments
    .map((s) => normalizeForQuoteMatch(s))
    .filter((s) => s.split(" ").filter(Boolean).length >= 4);

  if (longSegments.length === 0) return false;

  return longSegments.every((seg) => segmentAppearsInArticle(seg, normA));
}

function parseArticleNum(val: unknown): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const m = val.match(/\d+/);
    if (m) return Number(m[0]);
  }
  return -1;
}

function checkSubArticleExists(article: Article, subRef: string): boolean {
  const m = subRef.match(/\d+/);
  if (!m) return false;
  const subNum = m[0];
  return article.sub_articles.some((s) => s.number === subNum);
}

export function verifyAnswerCitations(
  answer: GeneratedAnswer,
  options: {
    allowedArticles?: number[];
    checkAllowedContext: boolean;
    articlesPath?: string;
  }
): VerifierReport {
  const filePath =
    options.articlesPath ??
    path.resolve(process.cwd(), "data/processed/articles.json");
  const articles = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Article[];
  const byNum = new Map<number, Article>(
    articles.map((a) => [a.article_number, a])
  );
  const allowedSet = new Set(options.allowedArticles ?? []);

  const details: CitationCheckDetail[] = [];
  let nonLegalItems = 0;

  // 1. Key points
  (answer.key_points ?? []).forEach((kp, idx) => {
    const artNum = parseArticleNum(kp.article);
    const article = byNum.get(artNum);
    const reasons: string[] = [];

    const article_exists = Boolean(article);
    if (!article_exists) {
      reasons.push(`Article ${artNum} does not exist in articles.json`);
    }

    let sub_article_exists: boolean | null = null;
    if (kp.sub_article && kp.sub_article.trim()) {
      sub_article_exists = article
        ? checkSubArticleExists(article, kp.sub_article)
        : false;
      if (!sub_article_exists) {
        reasons.push(
          `Sub-article ${kp.sub_article} not found in Article ${artNum}`
        );
      }
    }

    const quote_found = article
      ? quoteAppearsInArticle(kp.quote ?? "", `${article.title}\n${article.text}`)
      : false;
    if (!quote_found) {
      reasons.push(`Quote not found verbatim in Article ${artNum}`);
    }

    let in_allowed_context: boolean | null = null;
    if (options.checkAllowedContext) {
      in_allowed_context = allowedSet.has(artNum);
      if (!in_allowed_context) {
        reasons.push(`Article ${artNum} is outside the allowed context`);
      }
    }

    const is_fabricated =
      !article_exists || sub_article_exists === false || quote_found === false;
    const is_unsupported_context =
      !is_fabricated && in_allowed_context === false;

    details.push({
      kind: "key_point",
      index: idx,
      article: artNum,
      ...(kp.sub_article ? { sub_article: kp.sub_article } : {}),
      passed: reasons.length === 0,
      article_exists,
      sub_article_exists,
      in_allowed_context,
      quote_found,
      is_fabricated,
      is_unsupported_context,
      reasons,
    });
  });

  // 2. Checklist items (null/undefined article = non-legal item)
  (answer.checklist ?? []).forEach((chk, idx) => {
    if (chk.article === undefined || chk.article === null) {
      nonLegalItems += 1;
      return;
    }

    const artNum = parseArticleNum(chk.article);
    const article = byNum.get(artNum);
    const reasons: string[] = [];

    const article_exists = Boolean(article);
    if (!article_exists) {
      reasons.push(`Article ${artNum} does not exist in articles.json`);
    }

    let in_allowed_context: boolean | null = null;
    if (options.checkAllowedContext) {
      in_allowed_context = allowedSet.has(artNum);
      if (!in_allowed_context) {
        reasons.push(`Article ${artNum} is outside the allowed context`);
      }
    }

    const is_fabricated = !article_exists;
    const is_unsupported_context =
      !is_fabricated && in_allowed_context === false;

    details.push({
      kind: "checklist",
      index: idx,
      article: artNum,
      passed: reasons.length === 0,
      article_exists,
      sub_article_exists: null,
      in_allowed_context,
      quote_found: null,
      is_fabricated,
      is_unsupported_context,
      reasons,
    });
  });

  // 3. Deadlines
  (answer.deadlines ?? []).forEach((dl, idx) => {
    const artNum = parseArticleNum(dl.article);
    const article = byNum.get(artNum);
    const reasons: string[] = [];

    const article_exists = Boolean(article);
    if (!article_exists) {
      reasons.push(`Article ${artNum} does not exist in articles.json`);
    }

    let in_allowed_context: boolean | null = null;
    if (options.checkAllowedContext) {
      in_allowed_context = allowedSet.has(artNum);
      if (!in_allowed_context) {
        reasons.push(`Article ${artNum} is outside the allowed context`);
      }
    }

    const is_fabricated = !article_exists;
    const is_unsupported_context =
      !is_fabricated && in_allowed_context === false;

    details.push({
      kind: "deadline",
      index: idx,
      article: artNum,
      passed: reasons.length === 0,
      article_exists,
      sub_article_exists: null,
      in_allowed_context,
      quote_found: null,
      is_fabricated,
      is_unsupported_context,
      reasons,
    });
  });

  const passed = details.filter((d) => d.passed).length;
  const failed = details.length - passed;
  const fabricated = details.filter((d) => d.is_fabricated).length;
  const unsupported = details.filter((d) => d.is_unsupported_context).length;

  return {
    total_citations: details.length,
    passed_citations: passed,
    failed_citations: failed,
    fabricated_citations: fabricated,
    unsupported_context_citations: unsupported,
    non_legal_items: nonLegalItems,
    removed_count: 0,
    details,
  };
}

export function filterV3AnswerByVerifier(
  answer: GeneratedAnswer,
  report: VerifierReport
): { filteredAnswer: GeneratedAnswer; updatedReport: VerifierReport } {
  const failedKp = new Set(
    report.details
      .filter((d) => d.kind === "key_point" && !d.passed)
      .map((d) => d.index)
  );
  const failedChk = new Set(
    report.details
      .filter((d) => d.kind === "checklist" && !d.passed)
      .map((d) => d.index)
  );
  const failedDl = new Set(
    report.details
      .filter((d) => d.kind === "deadline" && !d.passed)
      .map((d) => d.index)
  );

  const removedCount = failedKp.size + failedChk.size + failedDl.size;

  const filteredAnswer: GeneratedAnswer = {
    ...answer,
    key_points: (answer.key_points ?? []).filter((_, idx) => !failedKp.has(idx)),
    checklist: (answer.checklist ?? []).filter((_, idx) => !failedChk.has(idx)),
    deadlines: (answer.deadlines ?? []).filter((_, idx) => !failedDl.has(idx)),
  };

  return {
    filteredAnswer,
    updatedReport: {
      ...report,
      removed_count: removedCount,
    },
  };
}
