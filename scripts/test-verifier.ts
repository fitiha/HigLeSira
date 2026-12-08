import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";
import { verifyAnswerCitations, type GeneratedAnswer } from "../src/lib/verifier.ts";

function makeBaseAnswer(
  keyPoints: GeneratedAnswer["key_points"],
  checklist: GeneratedAnswer["checklist"] = []
): GeneratedAnswer {
  return {
    applies: "yes",
    summary: "Test summary",
    key_points: keyPoints,
    checklist,
    deadlines: [],
    who_to_approach: [],
    confidence: "high",
    cannot_answer: false,
  };
}

function testQuoteMatching(): void {
  // 1. Exact quote (pass)
  const exact = verifyAnswerCitations(
    makeBaseAnswer([
      {
        claim: "Written statement required",
        article: 27,
        sub_article: "2/",
        quote:
          "Where an employer terminates a contract of employment in accordance with this Article, he shall give written statement specifying the reasons for and the date of termination.",
      },
    ]),
    { allowedArticles: [27], checkAllowedContext: true }
  );
  assert.equal(exact.passed_citations, 1, "Exact quote should pass");
  assert.equal(exact.fabricated_citations, 0);

  // 2. Quote with ellipsis and bracketed edit (pass)
  const ellipsis = verifyAnswerCitations(
    makeBaseAnswer([
      {
        claim: "Personal service exclusion",
        article: 3,
        sub_article: "2/",
        quote:
          "This Proclamation shall not, however, be applicable to the following employment relations: ... [the] contracts of personal service ;",
      },
    ]),
    { allowedArticles: [3], checkAllowedContext: true }
  );
  assert.equal(ellipsis.passed_citations, 1, "Ellipsis quote should pass");

  // 3. Paraphrase (fail)
  const paraphrase = verifyAnswerCitations(
    makeBaseAnswer([
      {
        claim: "Paraphrased termination rule",
        article: 27,
        sub_article: "2/",
        quote:
          "An employer who fires a worker must give a paper explaining why and when the firing happened.",
      },
    ]),
    { allowedArticles: [27], checkAllowedContext: true }
  );
  assert.equal(paraphrase.passed_citations, 0, "Paraphrase should fail");
  assert.equal(paraphrase.fabricated_citations, 1);

  // 4. Quote from a different article (fail)
  const wrongArticle = verifyAnswerCitations(
    makeBaseAnswer([
      {
        claim: "Quote from Art 36 attributed to Art 27",
        article: 27,
        quote:
          "wages and other payments connected with the termination due to the worker shall be paid within seven working days",
      },
    ]),
    { allowedArticles: [27, 36], checkAllowedContext: true }
  );
  assert.equal(wrongArticle.passed_citations, 0, "Wrong article quote should fail");
  assert.equal(wrongArticle.fabricated_citations, 1);

  // 5. Fabricated sub-article (fail)
  const badSub = verifyAnswerCitations(
    makeBaseAnswer([
      {
        claim: "Non-existent sub-article 99",
        article: 27,
        sub_article: "99/",
        quote:
          "Where an employer terminates a contract of employment in accordance with this Article, he shall give written statement specifying the reasons for and the date of termination.",
      },
    ]),
    { allowedArticles: [27], checkAllowedContext: true }
  );
  assert.equal(badSub.passed_citations, 0, "Fabricated sub-article should fail");
  assert.equal(badSub.fabricated_citations, 1);

  // 6. Null-article checklist item skipped and counted as non_legal_items
  const nonLegal = verifyAnswerCitations(
    makeBaseAnswer([], [
      {
        item: "Keep copies of payslips (general practice, not stated in the law)",
        article: null,
      },
    ]),
    { allowedArticles: [27], checkAllowedContext: true }
  );
  assert.equal(nonLegal.total_citations, 0);
  assert.equal(nonLegal.non_legal_items, 1);

  console.log("All 6 verifier unit tests passed!");
}

function testRuleArticleRefsExist(): void {
  const articlesPath = path.resolve(process.cwd(), "data/processed/articles.json");
  const articles = JSON.parse(fs.readFileSync(articlesPath, "utf-8")) as Article[];
  const validNums = new Set(articles.map((a) => a.article_number));

  const ruleFiles = [
    "data/rules/applicability.json",
    "data/rules/time_limits.json",
    "data/rules/checklists.json",
  ];
  let totalChecked = 0;

  for (const relPath of ruleFiles) {
    const rules = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), relPath), "utf-8")
    ) as { id: string; article_refs: string[] }[];
    for (const r of rules) {
      for (const ref of r.article_refs) {
        const m = ref.match(/\d+/);
        assert.ok(m, `Rule ${r.id} in ${relPath} has unparseable ref: ${ref}`);
        const num = Number(m[0]);
        assert.ok(
          validNums.has(num),
          `Rule ${r.id} in ${relPath} references missing Article ${num}`
        );
        totalChecked += 1;
      }
    }
  }

  console.log(`All ${totalChecked} rule article_refs exist in articles.json!`);
}

testQuoteMatching();
testRuleArticleRefsExist();
