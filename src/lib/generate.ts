import fs from "node:fs";
import path from "node:path";
import { assessApplicability, type ApplicabilityAssessment } from "./applicability.ts";
import type { Chunk } from "./chunks.ts";
import { GENERATION_MODEL } from "./config.ts";
import type { EmbeddingsFile } from "./embed.ts";
import { generateTextWithUsage, type TokenUsage } from "./gemini.ts";
import type { UserProfile } from "./profile.ts";
import { scopedSearch } from "./scopedSearch.ts";
import { VectorIndex } from "./vectorIndex.ts";
import {
  filterV3AnswerByVerifier,
  verifyAnswerCitations,
  type GeneratedAnswer,
  type VerifierReport,
} from "./verifier.ts";

export type PipelineVersion = "v1" | "v2" | "v3";

export interface PipelineOptions {
  articlesPath?: string;
  chunksPath?: string;
  embeddingsPath?: string;
  synonymsPath?: string;
  rulesDir?: string;
  promptsDir?: string;
  bypassCache?: boolean;
}

export interface AppliedRuleSummary {
  id: string;
  outcome: string;
  article_refs: string[];
  plain_explanation: string;
  source_quote: string;
  verified_level: "unreviewed" | "auto_checked" | "human_verified";
  auto_check?: "supported" | "partly_supported" | "unsupported" | "failed";
}

export interface PipelineResult {
  version: PipelineVersion;
  answer: GeneratedAnswer;
  pre_verification_answer?: GeneratedAnswer;
  retrieved_articles: number[];
  allowed_articles?: number[];
  chapters_display?: string[];
  rules_used?: AppliedRuleSummary[];
  has_unverified_rules?: boolean;
  has_unreviewed_rules?: boolean;
  has_auto_checked_only_rules?: boolean;
  has_partly_supported_rules?: boolean;
  gate_result: ApplicabilityAssessment | null;
  verifier_report: VerifierReport;
  latency_ms: number;
  tokens: TokenUsage;
}

interface RuleRecord {
  id: string;
  conditions: {
    role?: string;
    work_type?: string;
    contract_type?: string;
    tenure?: string | string[];
    situations?: string[];
  };
  outcome: string;
  article_refs: string[];
  plain_explanation: string;
  source_quote?: string;
  what_to_document?: string[];
  who_to_approach?: string[];
  steps_in_order?: string[];
  verified_level?: "unreviewed" | "auto_checked" | "human_verified";
  auto_check?: "supported" | "partly_supported" | "unsupported" | "failed";
  enabled?: boolean;
}

function loadPrompt(name: string, promptsDir?: string): string {
  const dir = promptsDir ?? path.resolve(process.cwd(), "prompts");
  return fs.readFileSync(path.join(dir, name), "utf-8");
}

function parseJsonAnswer(raw: string): GeneratedAnswer {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  const candidate = match ? match[0] : cleaned;

  try {
    const parsed = JSON.parse(candidate) as Partial<GeneratedAnswer>;
    const applies =
      parsed.applies === "yes" ||
      parsed.applies === "no" ||
      parsed.applies === "unclear"
        ? parsed.applies
        : "unclear";
    const confidence =
      parsed.confidence === "low" ||
      parsed.confidence === "medium" ||
      parsed.confidence === "high"
        ? parsed.confidence
        : "low";

    return {
      applies,
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      key_points: Array.isArray(parsed.key_points) ? parsed.key_points : [],
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
      deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
      who_to_approach: Array.isArray(parsed.who_to_approach)
        ? parsed.who_to_approach
        : [],
      confidence,
      cannot_answer: Boolean(parsed.cannot_answer),
    };
  } catch {
    return {
      applies: "unclear",
      summary: "Failed to parse structured JSON response from model.",
      key_points: [],
      checklist: [],
      deadlines: [],
      who_to_approach: [],
      confidence: "low",
      cannot_answer: true,
    };
  }
}

function ruleMatchesProfile(
  rule: RuleRecord,
  profile: UserProfile,
  activeTopics: string[]
): boolean {
  const c = rule.conditions ?? {};
  if (c.role && c.role !== profile.role) return false;
  if (c.work_type && c.work_type !== profile.work_type) return false;
  if (c.contract_type && c.contract_type !== profile.contract_type) return false;
  if (c.tenure) {
    const allowed = Array.isArray(c.tenure) ? c.tenure : [c.tenure];
    if (!allowed.includes(profile.tenure)) return false;
  }
  if (c.situations && c.situations.length > 0) {
    const topicSet = new Set([...profile.situations, ...activeTopics]);
    if (!c.situations.some((s) => topicSet.has(s))) return false;
  }
  return true;
}

function loadMatchingRulesText(
  profile: UserProfile,
  activeTopics: string[],
  rulesDir?: string
): { rulesText: string; ruleArticles: number[]; rulesUsed: AppliedRuleSummary[] } {
  const dir = rulesDir ?? path.resolve(process.cwd(), "data/rules");
  const timeLimits = JSON.parse(
    fs.readFileSync(path.join(dir, "time_limits.json"), "utf-8")
  ) as RuleRecord[];
  const checklists = JSON.parse(
    fs.readFileSync(path.join(dir, "checklists.json"), "utf-8")
  ) as RuleRecord[];

  const matchedTime = timeLimits.filter(
    (r) => r.enabled !== false && ruleMatchesProfile(r, profile, activeTopics)
  );
  const matchedCheck = checklists.filter(
    (r) => r.enabled !== false && ruleMatchesProfile(r, profile, activeTopics)
  );

  const ruleArticleSet = new Set<number>();
  const rulesUsed: AppliedRuleSummary[] = [];
  const collectRefs = (refs: string[]) => {
    for (const ref of refs) {
      const m = ref.match(/\d+/);
      if (m) ruleArticleSet.add(Number(m[0]));
    }
  };

  const lines: string[] = [];
  for (const r of matchedTime) {
    collectRefs(r.article_refs);
    const vLevel = r.verified_level ?? "unreviewed";
    rulesUsed.push({
      id: r.id,
      outcome: r.outcome,
      article_refs: r.article_refs,
      plain_explanation: r.plain_explanation,
      source_quote: r.source_quote ?? "",
      verified_level: vLevel,
      auto_check: r.auto_check,
    });
    const tag =
      vLevel === "human_verified"
        ? "[Human verified]"
        : vLevel === "auto_checked"
        ? "[Auto checked]"
        : "[Unreviewed rule]";
    lines.push(
      `${tag} (${r.id}) ${r.article_refs.join(", ")}: ${r.outcome} — ${r.plain_explanation}`
    );
  }
  for (const r of matchedCheck) {
    collectRefs(r.article_refs);
    const vLevel = r.verified_level ?? "unreviewed";
    rulesUsed.push({
      id: r.id,
      outcome: r.outcome,
      article_refs: r.article_refs,
      plain_explanation: r.plain_explanation,
      source_quote: r.source_quote ?? "",
      verified_level: vLevel,
      auto_check: r.auto_check,
    });
    const tag =
      vLevel === "human_verified"
        ? "[Human verified]"
        : vLevel === "auto_checked"
        ? "[Auto checked]"
        : "[Unreviewed rule]";
    lines.push(`${tag} (${r.id}) ${r.article_refs.join(", ")}: ${r.plain_explanation}`);
    if (r.what_to_document?.length) {
      lines.push(`  Document: ${r.what_to_document.join(" | ")}`);
    }
    if (r.who_to_approach?.length) {
      lines.push(`  Approach: ${r.who_to_approach.join(" | ")}`);
    }
    if (r.steps_in_order?.length) {
      lines.push(`  Steps: ${r.steps_in_order.join(" | ")}`);
    }
  }
  return {
    rulesText: lines.length > 0 ? lines.join("\n") : "No matching rules.",
    ruleArticles: Array.from(ruleArticleSet),
    rulesUsed,
  };
}

function formatChunksContext(chunks: Chunk[]): string {
  return chunks
    .map(
      (c) =>
        `--- Article ${c.article_number}: ${c.title} ---\n${c.display_text}`
    )
    .join("\n\n");
}

export async function runPipeline(
  version: PipelineVersion,
  profile: UserProfile,
  question: string,
  options: PipelineOptions = {}
): Promise<PipelineResult> {
  const start = Date.now();
  const articlesPath =
    options.articlesPath ??
    path.resolve(process.cwd(), "data/processed/articles.json");
  const chunksPath =
    options.chunksPath ??
    path.resolve(process.cwd(), "data/processed/chunks.json");
  const embeddingsPath =
    options.embeddingsPath ??
    path.resolve(process.cwd(), "data/processed/embeddings.json");

  const bypassCache = options.bypassCache ?? false;

  if (version === "v1") {
    const template = loadPrompt("v1_plain.txt", options.promptsDir);
    const prompt = template
      .replace("{{PROFILE}}", JSON.stringify(profile, null, 2))
      .replace("{{QUESTION}}", question);

    const gen = await generateTextWithUsage(prompt, {
      model: GENERATION_MODEL,
      temperature: 0,
      bypassCache,
    });
    const answer = parseJsonAnswer(gen.text);
    const verifier_report = verifyAnswerCitations(answer, {
      checkAllowedContext: false,
      articlesPath,
    });

    return {
      version,
      answer,
      retrieved_articles: [],
      allowed_articles: [],
      gate_result: null,
      verifier_report,
      latency_ms: Date.now() - start,
      tokens: gen.usage,
    };
  }

  if (version === "v2") {
    const chunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8")) as Chunk[];
    const embeddings = JSON.parse(
      fs.readFileSync(embeddingsPath, "utf-8")
    ) as EmbeddingsFile;
    const vectorIndex = new VectorIndex(chunks, embeddings);
    const ranked = await vectorIndex.search(question, bypassCache);
    const top5Chunks = ranked.slice(0, 5).map((r) => r.chunk);
    const retrievedArticles = Array.from(
      new Set(top5Chunks.map((c) => c.article_number))
    );

    const template = loadPrompt("v2_rag.txt", options.promptsDir);
    const prompt = template
      .replace("{{CONTEXT}}", formatChunksContext(top5Chunks))
      .replace("{{QUESTION}}", question);

    const gen = await generateTextWithUsage(prompt, {
      model: GENERATION_MODEL,
      temperature: 0,
      bypassCache,
    });
    const answer = parseJsonAnswer(gen.text);
    const verifier_report = verifyAnswerCitations(answer, {
      allowedArticles: retrievedArticles,
      checkAllowedContext: true,
      articlesPath,
    });

    return {
      version,
      answer,
      retrieved_articles: retrievedArticles,
      allowed_articles: retrievedArticles,
      gate_result: null,
      verifier_report,
      latency_ms: Date.now() - start,
      tokens: gen.usage,
    };
  }

  // V3 LabourLens
  const gate = assessApplicability(profile, articlesPath);
  if (gate.result !== "applies") {
    const gateAnswer: GeneratedAnswer = {
      applies: gate.result === "does_not_apply" ? "no" : "unclear",
      summary: gate.reason,
      key_points: gate.quotes.map((q) => ({
        claim: gate.reason,
        article: q.article_number,
        sub_article: q.sub_article,
        quote: q.quote,
      })),
      checklist: [],
      deadlines: [],
      who_to_approach:
        gate.result === "unclear"
          ? ["Labour office (to check if a Council of Ministers regulation applies)"]
          : [],
      confidence: "high",
      cannot_answer: false,
    };
    const retrievedFromGate = Array.from(
      new Set(gate.quotes.map((q) => q.article_number))
    );
    const verifier_report = verifyAnswerCitations(gateAnswer, {
      allowedArticles: retrievedFromGate,
      checkAllowedContext: true,
      articlesPath,
    });

    return {
      version,
      answer: gateAnswer,
      pre_verification_answer: gateAnswer,
      retrieved_articles: retrievedFromGate,
      allowed_articles: retrievedFromGate,
      gate_result: gate,
      verifier_report,
      latency_ms: Date.now() - start,
      tokens: { prompt_tokens: 0, output_tokens: 0, total_tokens: 0 },
    };
  }

  const scoped = await scopedSearch(profile, question, {
    topK: 8,
    articlesPath,
    chunksPath,
    embeddingsPath,
    synonymsPath: options.synonymsPath,
    bypassCache,
  });

  const retrievedChunks = scoped.hybridTop.map((r) => r.chunk);
  const retrievedArticles = retrievedChunks.map((c) => c.article_number);
  const { rulesText, ruleArticles, rulesUsed } = loadMatchingRulesText(
    profile,
    scoped.route.topics,
    options.rulesDir
  );
  const allowedArticles = Array.from(
    new Set([...retrievedArticles, ...ruleArticles])
  );

  const template = loadPrompt("v3_full.txt", options.promptsDir);
  const prompt = template
    .replace("{{PROFILE}}", JSON.stringify(profile, null, 2))
    .replace("{{CONTEXT}}", formatChunksContext(retrievedChunks))
    .replace("{{RULES}}", rulesText)
    .replace("{{QUESTION}}", question);

  const gen = await generateTextWithUsage(prompt, {
    model: GENERATION_MODEL,
    temperature: 0,
    bypassCache,
  });
  const preVerificationAnswer = parseJsonAnswer(gen.text);
  const rawReport = verifyAnswerCitations(preVerificationAnswer, {
    allowedArticles,
    checkAllowedContext: true,
    articlesPath,
  });
  const { filteredAnswer, updatedReport } = filterV3AnswerByVerifier(
    preVerificationAnswer,
    rawReport
  );

  return {
    version,
    answer: filteredAnswer,
    pre_verification_answer: preVerificationAnswer,
    retrieved_articles: retrievedArticles,
    allowed_articles: allowedArticles,
    chapters_display: scoped.chapters_display,
    rules_used: rulesUsed,
    has_unverified_rules: rulesUsed.some((r) => r.verified_level !== "human_verified"),
    has_unreviewed_rules: rulesUsed.some((r) => r.verified_level === "unreviewed"),
    has_auto_checked_only_rules: rulesUsed.some((r) => r.verified_level === "auto_checked"),
    has_partly_supported_rules: rulesUsed.some((r) => r.auto_check === "partly_supported"),
    gate_result: gate,
    verifier_report: updatedReport,
    latency_ms: Date.now() - start,
    tokens: gen.usage,
  };
}
