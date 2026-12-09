import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";
import { GENERATION_MODEL } from "../src/lib/config.ts";
import { generateText } from "../src/lib/gemini.ts";
import { normalizeForQuoteMatch } from "../src/lib/verifier.ts";

const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const RULES_DIR = path.resolve(process.cwd(), "data/rules");
const REPORT_PATH = path.join(RULES_DIR, "rule_check_report.md");

interface RuleRecord {
  id: string;
  conditions: Record<string, unknown>;
  outcome: string;
  article_refs: string[];
  plain_explanation: string;
  what_to_document?: string[];
  who_to_approach?: string[];
  steps_in_order?: string[];
  source_quote: string;
  verified?: boolean;
  verified_level?: "unreviewed" | "auto_checked" | "human_verified";
  auto_check?: "supported" | "partly_supported" | "unsupported" | "failed";
  auto_check_reason?: string;
  enabled?: boolean;
}

function extractArticleNums(refs: string[]): number[] {
  const nums = new Set<number>();
  for (const r of refs) {
    const m = r.match(/\d+/);
    if (m) nums.add(Number(m[0]));
  }
  return Array.from(nums);
}

function checkQuoteInArticles(
  quote: string,
  citedArticles: Article[]
): boolean {
  const combinedNorm = normalizeForQuoteMatch(
    citedArticles.map((a) => `${a.title}\n${a.text}`).join("\n\n")
  );
  // Split multi-part quotes separated by double newlines or ellipsis
  const parts = quote
    .split(/\n\n+|\.\.\.|…/)
    .map((p) => normalizeForQuoteMatch(p))
    .filter((p) => p.length > 0);
  if (parts.length === 0) return false;
  return parts.every((p) => combinedNorm.includes(p));
}

async function checkRuleWithModel(
  rule: RuleRecord,
  citedArticles: Article[]
): Promise<{ status: "supported" | "partly_supported" | "unsupported"; reason: string }> {
  const articlesText = citedArticles
    .map((a) => `Article ${a.article_number}: ${a.title}\n${a.text}`)
    .join("\n\n---\n\n");

  const prompt = `You are verifying a rule summary against Ethiopia's Labour Proclamation No. 1156/2019.
Read ONLY the cited article text below and judge whether the rule's outcome and explanation are:
- "supported": every legal claim and number in the explanation is directly supported by the cited text (note: items explicitly marked "general practice, not stated in the law" are non-legal advice and do not make a rule unsupported).
- "partly_supported": some parts are supported, or a detail is slightly overstated or missing nuance.
- "unsupported": contradicts the cited text or states a legal fact/number not in the cited text.

Return ONLY valid JSON: {"status": "supported" | "partly_supported" | "unsupported", "reason": "one-line reason"}

Cited Articles:
${articlesText}

Rule (${rule.id}):
Outcome: ${rule.outcome}
Explanation: ${rule.plain_explanation}`;

  const raw = await generateText(prompt, {
    model: GENERATION_MODEL,
    temperature: 0,
  });
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) {
    return { status: "partly_supported", reason: "Could not parse model JSON." };
  }
  try {
    const parsed = JSON.parse(m[0]) as { status?: string; reason?: string };
    const status =
      parsed.status === "supported" ||
      parsed.status === "partly_supported" ||
      parsed.status === "unsupported"
        ? parsed.status
        : "partly_supported";
    return {
      status,
      reason: String(parsed.reason ?? "").replace(/\s+/g, " ").trim(),
    };
  } catch {
    return { status: "partly_supported", reason: "JSON parse error." };
  }
}

async function main(): Promise<void> {
  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];
  const byNum = new Map(articles.map((a) => [a.article_number, a]));

  const files = ["applicability.json", "time_limits.json", "checklists.json"];
  const levelCounts: Record<string, number> = {
    unreviewed: 0,
    auto_checked: 0,
    human_verified: 0,
  };
  const checkCounts: Record<string, number> = {
    supported: 0,
    partly_supported: 0,
    unsupported: 0,
    failed: 0,
  };
  const flagged: { file: string; id: string; status: string; reason: string }[] =
    [];

  for (const fname of files) {
    const fpath = path.join(RULES_DIR, fname);
    const rules = JSON.parse(fs.readFileSync(fpath, "utf-8")) as RuleRecord[];

    for (const r of rules) {
      delete r.verified;
      const artNums = extractArticleNums(r.article_refs);
      const cited = artNums
        .map((n) => byNum.get(n))
        .filter((a): a is Article => Boolean(a));

      const quoteOk =
        cited.length === artNums.length &&
        checkQuoteInArticles(r.source_quote, cited);

      if (!quoteOk) {
        r.auto_check = "failed";
        r.auto_check_reason =
          "source_quote did not match verbatim in cited article(s).";
        r.verified_level = "unreviewed";
        r.enabled = false;
        checkCounts.failed += 1;
        levelCounts.unreviewed += 1;
        flagged.push({
          file: fname,
          id: r.id,
          status: "failed",
          reason: r.auto_check_reason,
        });
        continue;
      }

      const modelRes = await checkRuleWithModel(r, cited);
      r.auto_check = modelRes.status;
      r.auto_check_reason = modelRes.reason;

      if (modelRes.status === "unsupported") {
        r.verified_level = "unreviewed";
        r.enabled = false;
      } else {
        // Auto checks may set auto_checked only, never human_verified
        if (r.verified_level !== "human_verified") {
          r.verified_level = "auto_checked";
        }
        r.enabled = true;
      }

      checkCounts[modelRes.status] += 1;
      levelCounts[r.verified_level] += 1;

      if (modelRes.status !== "supported") {
        flagged.push({
          file: fname,
          id: r.id,
          status: modelRes.status,
          reason: modelRes.reason,
        });
      }
    }

    fs.writeFileSync(fpath, JSON.stringify(rules, null, 2) + "\n", "utf-8");
  }

  const total = Object.values(levelCounts).reduce((a, b) => a + b, 0);
  const reportLines = [
    "# Automated Rule Check Report",
    "",
    `- **Total rules checked:** ${total}`,
    `- **By \`verified_level\`:** \`unreviewed\`=${levelCounts.unreviewed}, \`auto_checked\`=${levelCounts.auto_checked}, \`human_verified\`=${levelCounts.human_verified}`,
    `- **By \`auto_check\`:** \`supported\`=${checkCounts.supported}, \`partly_supported\`=${checkCounts.partly_supported}, \`unsupported\`=${checkCounts.unsupported}, \`failed\`=${checkCounts.failed}`,
    "",
    "## Flagged Rules (failed, unsupported, or partly_supported)",
    "",
  ];

  if (flagged.length === 0) {
    reportLines.push("None.");
  } else {
    reportLines.push("| File | Rule ID | Status | Reason |");
    reportLines.push("| :--- | :--- | :--- | :--- |");
    for (const f of flagged) {
      reportLines.push(`| ${f.file} | \`${f.id}\` | ${f.status} | ${f.reason} |`);
    }
  }

  fs.writeFileSync(REPORT_PATH, reportLines.join("\n") + "\n", "utf-8");
  console.log(`Rule check complete -> ${REPORT_PATH}`);
  console.log("verified_level:", levelCounts);
  console.log("auto_check:", checkCounts);
}

main().catch((err: unknown) => {
  console.error("Rule check failed:", err);
  process.exit(1);
});
