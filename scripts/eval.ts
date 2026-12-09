import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { BM25Index } from "../src/lib/bm25.ts";
import type { Chunk } from "../src/lib/chunks.ts";
import { EMBEDDING_MODEL, GENERATION_MODEL } from "../src/lib/config.ts";
import type { EmbeddingsFile } from "../src/lib/embed.ts";
import { expandQuery } from "../src/lib/expand.ts";
import { runPipeline, type PipelineResult, type PipelineVersion } from "../src/lib/generate.ts";
import { hybridSearch } from "../src/lib/hybrid.ts";
import { validateProfile } from "../src/lib/profile.ts";
import { routeProfileToChapters } from "../src/lib/router.ts";
import { VectorIndex } from "../src/lib/vectorIndex.ts";
import { verifyAnswerCitations, type GeneratedAnswer } from "../src/lib/verifier.ts";

interface EvalScenario {
  id: string;
  split: "dev" | "heldout";
  label_status?: "draft" | "ai_checked" | "needs_review" | "human_verified" | "verified";
  role: string;
  work_type: string;
  contract_type: string;
  tenure: string;
  situations: string[];
  question: string;
  gold_articles: number[];
  gold_deadline_articles: number[];
  applies: "yes" | "no" | "unclear";
  expected_deadline: string;
  topic: string;
  notes: string;
}

interface ScenarioMetrics {
  id: string;
  split: "dev" | "heldout";
  label_status: string;
  version: string;
  topic: string;
  article_hit: number;
  recall: number;
  precision: number;
  cited_count: number;
  gold_count: number;
  has_fabricated: number;
  fabricated_citation_rate: number;
  unsupported_context_rate: number;
  outside_gold_rate: number;
  removed_by_verifier: number;
  non_legal_items: number;
  applicability_accuracy: number;
  deadline_accuracy: number | null;
  latency_ms: number;
  tokens: number;
}

const SCENARIOS_PATH = path.resolve(process.cwd(), "data/eval/scenarios.json");
const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const CHUNKS_PATH = path.resolve(process.cwd(), "data/processed/chunks.json");
const EMBEDDINGS_PATH = path.resolve(process.cwd(), "data/processed/embeddings.json");
const RESULTS_DIR = path.resolve(process.cwd(), "results");
const PROMPT_HASHES_PATH = path.join(RESULTS_DIR, "prompt_hashes.json");

function parseArgs(): {
  limit: number | null;
  estimateOnly: boolean;
  generateOnly: boolean;
  acceptChanges: boolean;
} {
  const args = process.argv.slice(2);
  let limit: number | null = null;
  let estimateOnly = false;
  let generateOnly = false;
  let acceptChanges = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--limit" && args[i + 1]) {
      limit = Number(args[i + 1]);
      i++;
    } else if (args[i] === "--estimate-only") {
      estimateOnly = true;
    } else if (args[i] === "--generate-only") {
      generateOnly = true;
    } else if (args[i] === "--accept-changes") {
      acceptChanges = true;
    }
  }
  return { limit, estimateOnly, generateOnly, acceptChanges };
}

function computeFreezeHashes(): Record<string, string> {
  const hashes: Record<string, string> = {};
  const files: string[] = [
    "prompts/v1_plain.txt",
    "prompts/v2_rag.txt",
    "prompts/v3_full.txt",
    "data/rules/applicability.json",
    "data/rules/time_limits.json",
    "data/rules/checklists.json",
    "data/rules/synonyms.json",
    "data/eval/scenarios_template.csv",
  ];
  for (const rel of files) {
    const abs = path.resolve(process.cwd(), rel);
    if (fs.existsSync(abs)) {
      hashes[rel] = crypto
        .createHash("sha256")
        .update(fs.readFileSync(abs, "utf-8"))
        .digest("hex");
    }
  }
  return hashes;
}

function recordFreezeHashes(): void {
  const hashes = computeFreezeHashes();
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    PROMPT_HASHES_PATH,
    JSON.stringify(
      { recorded_at: new Date().toISOString(), hashes },
      null,
      2
    ) + "\n",
    "utf-8"
  );
  console.log(`Recorded freeze hashes (${Object.keys(hashes).length} files) -> ${PROMPT_HASHES_PATH}`);
}

function verifyFreezeHashes(acceptChanges: boolean): void {
  if (!fs.existsSync(PROMPT_HASHES_PATH)) {
    recordFreezeHashes();
    return;
  }
  const saved = JSON.parse(fs.readFileSync(PROMPT_HASHES_PATH, "utf-8")) as {
    hashes: Record<string, string>;
  };
  const current = computeFreezeHashes();
  const changed = Object.keys(current).filter(
    (k) => saved.hashes[k] && saved.hashes[k] !== current[k]
  );
  if (changed.length > 0 && !acceptChanges) {
    console.error(
      `ERROR: Frozen files changed since generation (${changed.join(", ")}). Re-run with --accept-changes to score anyway.`
    );
    process.exit(1);
  }
}

function citedArticlesFromAnswer(ans: GeneratedAnswer): number[] {
  const set = new Set<number>();
  for (const kp of ans.key_points ?? []) {
    if (typeof kp.article === "number" && kp.article > 0) set.add(kp.article);
  }
  for (const chk of ans.checklist ?? []) {
    if (typeof chk.article === "number" && chk.article > 0) set.add(chk.article);
  }
  for (const dl of ans.deadlines ?? []) {
    if (typeof dl.article === "number" && dl.article > 0) set.add(dl.article);
  }
  return Array.from(set);
}

function computeMetrics(
  scn: EvalScenario,
  versionLabel: string,
  ans: GeneratedAnswer,
  allowedArticles: number[],
  checkAllowedContext: boolean,
  removedByVerifier: number,
  latencyMs: number,
  tokens: number
): ScenarioMetrics {
  const verifier = verifyAnswerCitations(ans, {
    allowedArticles,
    checkAllowedContext,
  });

  const cited = citedArticlesFromAnswer(ans);
  const gold = new Set(scn.gold_articles);
  const hits = cited.filter((a) => gold.has(a));
  const outsideGoldCount = cited.filter((a) => !gold.has(a)).length;

  const article_hit = hits.length > 0 ? 1 : 0;
  const recall = gold.size > 0 ? hits.length / gold.size : 1;
  const precision = cited.length > 0 ? hits.length / cited.length : 0;

  const totalCit = verifier.total_citations;
  const has_fabricated = verifier.fabricated_citations > 0 ? 1 : 0;
  const fabricated_citation_rate =
    totalCit > 0 ? verifier.fabricated_citations / totalCit : 0;
  const unsupported_context_rate =
    totalCit > 0 ? verifier.unsupported_context_citations / totalCit : 0;
  const outside_gold_rate =
    cited.length > 0 ? outsideGoldCount / cited.length : 0;

  const applicability_accuracy = ans.applies === scn.applies ? 1 : 0;

  let deadline_accuracy: number | null = null;
  if (scn.gold_deadline_articles && scn.gold_deadline_articles.length > 0) {
    const dlGold = new Set(scn.gold_deadline_articles);
    const dlCited = new Set<number>([
      ...(ans.deadlines ?? []).map((d) => d.article),
      ...(ans.key_points ?? []).map((k) => k.article),
    ]);
    deadline_accuracy = Array.from(dlCited).some((a) => dlGold.has(a)) ? 1 : 0;
  }

  return {
    id: scn.id,
    split: scn.split ?? "dev",
    label_status: scn.label_status ?? "draft",
    version: versionLabel,
    topic: scn.topic,
    article_hit,
    recall,
    precision,
    cited_count: cited.length,
    gold_count: gold.size,
    has_fabricated,
    fabricated_citation_rate,
    unsupported_context_rate,
    outside_gold_rate,
    removed_by_verifier: removedByVerifier,
    non_legal_items: verifier.non_legal_items,
    applicability_accuracy,
    deadline_accuracy,
    latency_ms: latencyMs,
    tokens,
  };
}

function bootstrapCI(values: number[], resamples = 1000): [number, number, number] {
  if (values.length === 0) return [0, 0, 0];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const means: number[] = [];
  let seed = 1156;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let r = 0; r < resamples; r++) {
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      sum += values[Math.floor(rand() * values.length)];
    }
    means.push(sum / values.length);
  }
  means.sort((a, b) => a - b);
  return [
    mean,
    means[Math.floor(0.025 * resamples)],
    means[Math.floor(0.975 * resamples)],
  ];
}

function pairedBootstrapDiffCI(
  aVals: number[],
  bVals: number[],
  resamples = 1000
): [number, number, number] {
  const diffs = aVals.map((a, i) => a - bVals[i]);
  return bootstrapCI(diffs, resamples);
}

function exactMcNemar(aVals: number[], bVals: number[]): { b: number; c: number; p: number } {
  let b = 0; // a=1, b=0
  let c = 0; // a=0, b=1
  for (let i = 0; i < aVals.length; i++) {
    if (aVals[i] === 1 && bVals[i] === 0) b++;
    if (aVals[i] === 0 && bVals[i] === 1) c++;
  }
  const n = b + c;
  if (n === 0) return { b, c, p: 1.0 };
  const k = Math.min(b, c);
  let cdf = 0;
  let comb = 1;
  for (let i = 0; i <= k; i++) {
    if (i > 0) comb = (comb * (n - i + 1)) / i;
    cdf += comb * Math.pow(0.5, n);
  }
  return { b, c, p: Math.min(1.0, 2 * cdf) };
}

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const esc = (v: string | number | null) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [headers.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n") + "\n";
}

function isCheckedStatus(st: string): boolean {
  return st === "ai_checked" || st === "human_verified" || st === "verified";
}

function isHumanVerifiedStatus(st: string): boolean {
  return st === "human_verified" || st === "verified";
}

function weightedRrfTop5(
  bm25Ranked: { chunk: Chunk; rank: number }[],
  vectorRanked: { chunk: Chunk; rank: number }[],
  bm25Weight: number,
  vecWeight: number,
  k = 60
): number[] {
  const bmById = new Map(bm25Ranked.map((r) => [r.chunk.chunk_id, r]));
  const vecById = new Map(vectorRanked.map((r) => [r.chunk.chunk_id, r]));
  const fused: { art: number; score: number }[] = [];
  for (const [id, bm] of bmById.entries()) {
    const vec = vecById.get(id);
    if (!vec) continue;
    const score =
      bm25Weight * (1 / (k + bm.rank)) + vecWeight * (1 / (k + vec.rank));
    fused.push({ art: bm.chunk.article_number, score });
  }
  fused.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.art - b.art));
  const top5: number[] = [];
  for (const item of fused) {
    if (!top5.includes(item.art)) top5.push(item.art);
    if (top5.length >= 5) break;
  }
  return top5;
}

async function main(): Promise<void> {
  const { limit, estimateOnly, generateOnly, acceptChanges } = parseArgs();
  const allScenarios = JSON.parse(
    fs.readFileSync(SCENARIOS_PATH, "utf-8")
  ) as EvalScenario[];
  const scenarios = limit ? allScenarios.slice(0, limit) : allScenarios;

  const estGenCalls = scenarios.length * 4;
  const estEmbedCalls = scenarios.length * 3;
  console.log("=== API CALL & FREE-TIER QUOTA ESTIMATE ===");
  console.log(`Scenarios: ${scenarios.length}`);
  console.log(`Generation model (${GENERATION_MODEL}): worst-case ~${estGenCalls} uncached calls (free tier: 15 RPM, 250,000 TPM)`);
  console.log(`Embedding model (${EMBEDDING_MODEL}): worst-case ~${estEmbedCalls} uncached query calls (free tier: 100 RPM, 1,000 RPD)`);

  if (estimateOnly) return;

  const versions: PipelineVersion[] = ["v1", "v2", "v3"];

  if (generateOnly) {
    if (!limit) recordFreezeHashes();
    let successCount = 0;
    let failureCount = 0;
    let skippedCached = 0;

    for (let i = 0; i < scenarios.length; i++) {
      const scn = scenarios[i];
      const profile = validateProfile({
        role: scn.role,
        work_type: scn.work_type,
        contract_type: scn.contract_type,
        tenure: scn.tenure,
        situations: scn.situations,
      });

      for (const v of versions) {
        const rawPath = path.join(RESULTS_DIR, "raw", v, `${scn.id}.json`);
        if (fs.existsSync(rawPath)) {
          skippedCached += 1;
          successCount += 1;
          continue;
        }
        try {
          const res = await runPipeline(v, profile, scn.question);
          fs.mkdirSync(path.dirname(rawPath), { recursive: true });
          fs.writeFileSync(rawPath, JSON.stringify(res, null, 2) + "\n", "utf-8");
          successCount += 1;
        } catch (err: unknown) {
          failureCount += 1;
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`[ERROR] ${scn.id} (${v}): ${msg}`);
        }
      }
      if ((i + 1) % 5 === 0 || i + 1 === scenarios.length) {
        console.log(
          `Generation progress: ${i + 1}/${scenarios.length} scenarios | ok=${successCount} (reused=${skippedCached}), err=${failureCount}`
        );
      }
    }
    console.log(
      `--generate-only finished: ok=${successCount} (reused=${skippedCached}), err=${failureCount}`
    );
    if (failureCount > 0) process.exit(1);
    return;
  }

  verifyFreezeHashes(acceptChanges);

  const perScenarioRows: ScenarioMetrics[] = [];
  const rawByKey = new Map<string, PipelineResult>();

  for (const scn of scenarios) {
    const profile = validateProfile({
      role: scn.role,
      work_type: scn.work_type,
      contract_type: scn.contract_type,
      tenure: scn.tenure,
      situations: scn.situations,
    });

    for (const v of versions) {
      const rawPath = path.join(RESULTS_DIR, "raw", v, `${scn.id}.json`);
      let res: PipelineResult;
      if (fs.existsSync(rawPath)) {
        res = JSON.parse(fs.readFileSync(rawPath, "utf-8")) as PipelineResult;
      } else {
        res = await runPipeline(v, profile, scn.question);
        fs.mkdirSync(path.dirname(rawPath), { recursive: true });
        fs.writeFileSync(rawPath, JSON.stringify(res, null, 2) + "\n", "utf-8");
      }
      rawByKey.set(`${v}:${scn.id}`, res);

      const allowed = res.allowed_articles ?? res.retrieved_articles ?? [];
      const checkCtx = v !== "v1";

      perScenarioRows.push(
        computeMetrics(
          scn,
          v,
          res.answer,
          allowed,
          checkCtx,
          res.verifier_report.removed_count,
          res.latency_ms,
          res.tokens.total_tokens
        )
      );

      if (v === "v3" && res.pre_verification_answer) {
        perScenarioRows.push(
          computeMetrics(
            scn,
            "v3_pre_verifier",
            res.pre_verification_answer,
            allowed,
            true,
            0,
            res.latency_ms,
            res.tokens.total_tokens
          )
        );
      }
    }
  }

  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(RESULTS_DIR, "per_scenario.csv"),
    toCsv(
      [
        "id",
        "split",
        "label_status",
        "version",
        "topic",
        "article_hit",
        "recall",
        "precision",
        "cited_count",
        "gold_count",
        "has_fabricated",
        "fabricated_citation_rate",
        "unsupported_context_rate",
        "outside_gold_rate",
        "removed_by_verifier",
        "non_legal_items",
        "applicability_accuracy",
        "deadline_accuracy",
        "latency_ms",
        "tokens",
      ],
      perScenarioRows.map((r) => [
        r.id,
        r.split,
        r.label_status,
        r.version,
        r.topic,
        r.article_hit,
        r.recall.toFixed(4),
        r.precision.toFixed(4),
        r.cited_count,
        r.gold_count,
        r.has_fabricated,
        r.fabricated_citation_rate.toFixed(4),
        r.unsupported_context_rate.toFixed(4),
        r.outside_gold_rate.toFixed(4),
        r.removed_by_verifier,
        r.non_legal_items,
        r.applicability_accuracy,
        r.deadline_accuracy !== null ? r.deadline_accuracy : "",
        r.latency_ms,
        r.tokens,
      ])
    ),
    "utf-8"
  );

  const allVersions = ["v1", "v2", "v3_pre_verifier", "v3"];
  const labelScopes = ["all", "checked", "human_verified"] as const;
  const splits: ("dev" | "heldout" | "all")[] = ["dev", "heldout", "all"];
  const summaryRows: (string | number | null)[][] = [];

  const filterByScope = (rows: ScenarioMetrics[], scope: (typeof labelScopes)[number]) => {
    if (scope === "all") return rows;
    if (scope === "checked") return rows.filter((r) => isCheckedStatus(r.label_status));
    return rows.filter((r) => isHumanVerifiedStatus(r.label_status));
  };

  for (const scope of labelScopes) {
    const scopeRows = filterByScope(perScenarioRows, scope);
    for (const sp of splits) {
      const spRows = sp === "all" ? scopeRows : scopeRows.filter((r) => r.split === sp);
      if (spRows.length === 0) continue;

      for (const v of allVersions) {
        const rows = spRows.filter((r) => r.version === v);
        if (rows.length === 0) continue;
        const [hitM, hitLo, hitHi] = bootstrapCI(rows.map((r) => r.article_hit));
        const [recM, recLo, recHi] = bootstrapCI(rows.map((r) => r.recall));
        const [precM, precLo, precHi] = bootstrapCI(rows.map((r) => r.precision));
        const [fabM, fabLo, fabHi] = bootstrapCI(rows.map((r) => r.fabricated_citation_rate));
        const [unsupM] = bootstrapCI(rows.map((r) => r.unsupported_context_rate));
        const [outGoldM] = bootstrapCI(rows.map((r) => r.outside_gold_rate));
        const [appM, appLo, appHi] = bootstrapCI(rows.map((r) => r.applicability_accuracy));
        const dlVals = rows.map((r) => r.deadline_accuracy).filter((x): x is number => x !== null);
        const [dlM] = bootstrapCI(dlVals);
        const totalRemoved = rows.reduce((s, r) => s + r.removed_by_verifier, 0);
        const avgCited = rows.reduce((s, r) => s + r.cited_count, 0) / rows.length;
        const avgGold = rows.reduce((s, r) => s + r.gold_count, 0) / rows.length;
        const avgLat = rows.reduce((s, r) => s + r.latency_ms, 0) / rows.length;
        const avgTok = rows.reduce((s, r) => s + r.tokens, 0) / rows.length;

        summaryRows.push([
          scope,
          sp,
          v,
          rows.length,
          hitM.toFixed(4),
          hitLo.toFixed(4),
          hitHi.toFixed(4),
          recM.toFixed(4),
          recLo.toFixed(4),
          recHi.toFixed(4),
          precM.toFixed(4),
          precLo.toFixed(4),
          precHi.toFixed(4),
          fabM.toFixed(4),
          fabLo.toFixed(4),
          fabHi.toFixed(4),
          unsupM.toFixed(4),
          outGoldM.toFixed(4),
          totalRemoved,
          appM.toFixed(4),
          appLo.toFixed(4),
          appHi.toFixed(4),
          dlVals.length > 0 ? `${dlM.toFixed(4)} (n=${dlVals.length})` : `N/A (n=0)`,
          avgCited.toFixed(2),
          avgGold.toFixed(2),
          Math.round(avgLat),
          Math.round(avgTok),
        ]);
      }
    }
  }

  fs.writeFileSync(
    path.join(RESULTS_DIR, "summary.csv"),
    toCsv(
      [
        "label_scope",
        "split",
        "version",
        "n",
        "article_hit_mean",
        "article_hit_ci_low",
        "article_hit_ci_high",
        "recall_mean",
        "recall_ci_low",
        "recall_ci_high",
        "precision_mean",
        "precision_ci_low",
        "precision_ci_high",
        "fabricated_mean",
        "fabricated_ci_low",
        "fabricated_ci_high",
        "unsupported_context_mean",
        "outside_gold_mean",
        "removed_by_verifier_total",
        "applicability_mean",
        "applicability_ci_low",
        "applicability_ci_high",
        "deadline_accuracy",
        "avg_cited_articles",
        "avg_gold_articles",
        "avg_latency_ms",
        "avg_tokens",
      ],
      summaryRows
    ),
    "utf-8"
  );

  // By topic CSV (includes recall)
  const topics = Array.from(new Set(perScenarioRows.map((r) => r.topic))).sort();
  const byTopicRows: (string | number | null)[][] = [];
  for (const scope of labelScopes) {
    const scopeRows = filterByScope(perScenarioRows, scope);
    for (const t of topics) {
      for (const v of ["v1", "v2", "v3"]) {
        const rows = scopeRows.filter((r) => r.topic === t && r.version === v);
        if (rows.length === 0) continue;
        const hit = rows.reduce((s, r) => s + r.article_hit, 0) / rows.length;
        const rec = rows.reduce((s, r) => s + r.recall, 0) / rows.length;
        const app = rows.reduce((s, r) => s + r.applicability_accuracy, 0) / rows.length;
        const fab = rows.reduce((s, r) => s + r.fabricated_citation_rate, 0) / rows.length;
        byTopicRows.push([scope, t, v, rows.length, hit.toFixed(4), rec.toFixed(4), app.toFixed(4), fab.toFixed(4)]);
      }
    }
  }
  fs.writeFileSync(
    path.join(RESULTS_DIR, "by_topic.csv"),
    toCsv(
      ["label_scope", "topic", "version", "n", "article_hit", "recall", "applicability_accuracy", "fabricated_citation_rate"],
      byTopicRows
    ),
    "utf-8"
  );

  // Paired tests for "all" and "checked" scopes
  const pairedTestLines: string[] = [];
  for (const scope of ["all", "checked"] as const) {
    const scopeRows = filterByScope(perScenarioRows, scope);
    const byVer = (v: string) => scopeRows.filter((r) => r.version === v);
    const rV1 = byVer("v1");
    const rV2 = byVer("v2");
    const rV3Pre = byVer("v3_pre_verifier");
    const rV3 = byVer("v3");
    const nSc = rV3.length;

    const mcHit32 = exactMcNemar(rV3.map((r) => r.article_hit), rV2.map((r) => r.article_hit));
    const mcHit21 = exactMcNemar(rV2.map((r) => r.article_hit), rV1.map((r) => r.article_hit));
    const mcApp32 = exactMcNemar(rV3.map((r) => r.applicability_accuracy), rV2.map((r) => r.applicability_accuracy));
    const mcApp21 = exactMcNemar(rV2.map((r) => r.applicability_accuracy), rV1.map((r) => r.applicability_accuracy));
    const mcFab3Pre2 = exactMcNemar(rV3Pre.map((r) => r.has_fabricated), rV2.map((r) => r.has_fabricated));
    const mcFab32 = exactMcNemar(rV3.map((r) => r.has_fabricated), rV2.map((r) => r.has_fabricated));
    const mcFab21 = exactMcNemar(rV2.map((r) => r.has_fabricated), rV1.map((r) => r.has_fabricated));

    const [dHitM, dHitLo, dHitHi] = pairedBootstrapDiffCI(
      rV3.map((r) => r.article_hit),
      rV2.map((r) => r.article_hit)
    );
    const [dAppM, dAppLo, dAppHi] = pairedBootstrapDiffCI(
      rV3.map((r) => r.applicability_accuracy),
      rV2.map((r) => r.applicability_accuracy)
    );

    pairedTestLines.push(
      `### Paired Tests (${scope} scope, n=${nSc})`,
      "",
      `| Comparison | Metric | Discordant (b / c) | Exact McNemar p |`,
      `| :--- | :--- | :--- | ---: |`,
      `| V3 vs V2 | article_hit | ${mcHit32.b} / ${mcHit32.c} | ${mcHit32.p.toFixed(4)} |`,
      `| V2 vs V1 | article_hit | ${mcHit21.b} / ${mcHit21.c} | ${mcHit21.p.toFixed(4)} |`,
      `| V3 vs V2 | applicability_accuracy | ${mcApp32.b} / ${mcApp32.c} | ${mcApp32.p.toFixed(4)} |`,
      `| V2 vs V1 | applicability_accuracy | ${mcApp21.b} / ${mcApp21.c} | ${mcApp21.p.toFixed(4)} |`,
      `| V3_pre_verifier vs V2 | has_fabricated_citation | ${mcFab3Pre2.b} / ${mcFab3Pre2.c} | ${mcFab3Pre2.p.toFixed(4)} |`,
      `| V3 vs V2 | has_fabricated_citation | ${mcFab32.b} / ${mcFab32.c} | ${mcFab32.p.toFixed(4)} |`,
      `| V2 vs V1 | has_fabricated_citation | ${mcFab21.b} / ${mcFab21.c} | ${mcFab21.p.toFixed(4)} |`,
      "",
      `- **Paired Bootstrap 95% CI (V3 minus V2, ${scope}):** \`article_hit\` diff = ${dHitM.toFixed(4)} (${dHitLo.toFixed(4)} to ${dHitHi.toFixed(4)}); \`applicability\` diff = ${dAppM.toFixed(4)} (${dAppLo.toFixed(4)} to ${dAppHi.toFixed(4)})`,
      ""
    );
  }

  // Retrieval-level ablation (frozen) + Exploratory retrieval-only ablation (cached embeddings)
  const chunks = JSON.parse(fs.readFileSync(CHUNKS_PATH, "utf-8")) as Chunk[];
  const embeddings = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, "utf-8")) as EmbeddingsFile;
  const globalBm25 = new BM25Index(chunks);
  const globalVec = new VectorIndex(chunks, embeddings);

  const ablationModes = [
    "bm25_only",
    "vector_only",
    "hybrid_global",
    "scoped_hybrid_no_expand",
    "scoped_hybrid_with_expand",
  ] as const;
  const ablationStats: Record<string, { r5: number[]; h1: number[]; statuses: string[] }> = {};
  for (const m of ablationModes) ablationStats[m] = { r5: [], h1: [], statuses: [] };

  const expModes = [
    "global_rrf_1_1",
    "global_rrf_0.5_1",
    "global_rrf_0.25_1",
    "scoped_vector_only",
    "scoped_rrf_1_1",
    "scoped_rrf_0.5_1",
    "scoped_rrf_0.25_1",
  ] as const;
  const expStats: Record<string, { r5: number[]; h1: number[]; splits: string[] }> = {};
  for (const m of expModes) expStats[m] = { r5: [], h1: [], splits: [] };

  const dedupeTop5 = (arts: number[]) => {
    const s: number[] = [];
    for (const a of arts) {
      if (!s.includes(a)) s.push(a);
      if (s.length >= 5) break;
    }
    return s;
  };

  for (const scn of scenarios) {
    const gold = new Set(scn.gold_articles);
    const profile = validateProfile({
      role: scn.role,
      work_type: scn.work_type,
      contract_type: scn.contract_type,
      tenure: scn.tenure,
      situations: scn.situations,
    });

    const bmRes = globalBm25.search(scn.question);
    const vecRes = await globalVec.search(scn.question);
    const hybRes = await hybridSearch(scn.question, globalBm25, globalVec, 5, 60);

    const route = await routeProfileToChapters(profile, scn.question);
    const chapterSet = new Set(route.chapters);
    const scopedChunks =
      chapterSet.size === 0
        ? chunks
        : chunks.filter((c) => (c.chapter && chapterSet.has(c.chapter)) || c.article_number === 2 || c.article_number === 3);
    const scopedIds = new Set(scopedChunks.map((c) => c.chunk_id));
    const scopedEmb: EmbeddingsFile = {
      ...embeddings,
      chunks: embeddings.chunks.filter((e) => scopedIds.has(e.chunk_id)),
    };
    const scopedBm25 = new BM25Index(scopedChunks);
    const scopedVec = new VectorIndex(scopedChunks, scopedEmb);

    const scopedNoExp = await hybridSearch(scn.question, scopedBm25, scopedVec, 5, 60);
    const { expandedQuery } = expandQuery(scn.question);
    const scopedWithExp = await hybridSearch(expandedQuery, scopedBm25, scopedVec, 5, 60);

    const modeTop5: Record<string, number[]> = {
      bm25_only: dedupeTop5(bmRes.map((r) => r.chunk.article_number)),
      vector_only: dedupeTop5(vecRes.map((r) => r.chunk.article_number)),
      hybrid_global: hybRes.hybridTop.map((r) => r.article_number),
      scoped_hybrid_no_expand: scopedNoExp.hybridTop.map((r) => r.article_number),
      scoped_hybrid_with_expand: scopedWithExp.hybridTop.map((r) => r.article_number),
    };
    for (const m of ablationModes) {
      const top5 = modeTop5[m];
      const hits = top5.filter((a) => gold.has(a));
      ablationStats[m].r5.push(gold.size > 0 ? hits.length / gold.size : 1);
      ablationStats[m].h1.push(top5.length > 0 && gold.has(top5[0]) ? 1 : 0);
      ablationStats[m].statuses.push(scn.label_status ?? "draft");
    }

    // Exploratory weighted RRF & scoped vector-only (reusing cached embeddings)
    const scopedBmExp = scopedBm25.search(expandedQuery);
    const scopedVecExp = await scopedVec.search(expandedQuery);
    const expTop5: Record<string, number[]> = {
      global_rrf_1_1: weightedRrfTop5(bmRes, vecRes, 1, 1),
      "global_rrf_0.5_1": weightedRrfTop5(bmRes, vecRes, 0.5, 1),
      "global_rrf_0.25_1": weightedRrfTop5(bmRes, vecRes, 0.25, 1),
      scoped_vector_only: dedupeTop5(scopedVecExp.map((r) => r.chunk.article_number)),
      scoped_rrf_1_1: weightedRrfTop5(scopedBmExp, scopedVecExp, 1, 1),
      "scoped_rrf_0.5_1": weightedRrfTop5(scopedBmExp, scopedVecExp, 0.5, 1),
      "scoped_rrf_0.25_1": weightedRrfTop5(scopedBmExp, scopedVecExp, 0.25, 1),
    };
    for (const m of expModes) {
      const top5 = expTop5[m];
      const hits = top5.filter((a) => gold.has(a));
      expStats[m].r5.push(gold.size > 0 ? hits.length / gold.size : 1);
      expStats[m].h1.push(top5.length > 0 && gold.has(top5[0]) ? 1 : 0);
      expStats[m].splits.push(scn.split ?? "dev");
    }
  }

  const ablationRows: (string | number | null)[][] = [];
  for (const scope of labelScopes) {
    for (const m of ablationModes) {
      const indices = ablationStats[m].statuses
        .map((st, idx) => {
          if (scope === "all") return idx;
          if (scope === "checked" && isCheckedStatus(st)) return idx;
          if (scope === "human_verified" && isHumanVerifiedStatus(st)) return idx;
          return -1;
        })
        .filter((idx) => idx !== -1);
      if (indices.length === 0) continue;
      const r5Mean = indices.reduce((a, idx) => a + ablationStats[m].r5[idx], 0) / indices.length;
      const h1Mean = indices.reduce((a, idx) => a + ablationStats[m].h1[idx], 0) / indices.length;
      ablationRows.push([scope, m, indices.length, r5Mean.toFixed(4), h1Mean.toFixed(4)]);
    }
  }
  fs.writeFileSync(
    path.join(RESULTS_DIR, "ablation.csv"),
    toCsv(["label_scope", "method", "n", "recall_at_5", "hit_at_1"], ablationRows),
    "utf-8"
  );

  // Select best exploratory setting on dev only
  const evalSplitStats = (m: string, targetSplit: "dev" | "heldout" | "all") => {
    const idxs = expStats[m].splits
      .map((sp, i) => (targetSplit === "all" || sp === targetSplit ? i : -1))
      .filter((i) => i !== -1);
    const r5 = idxs.reduce((a, i) => a + expStats[m].r5[i], 0) / Math.max(1, idxs.length);
    const h1 = idxs.reduce((a, i) => a + expStats[m].h1[i], 0) / Math.max(1, idxs.length);
    return { n: idxs.length, r5, h1 };
  };
  const bestDevExp = [...expModes].sort((a, b) => {
    const sa = evalSplitStats(a, "dev");
    const sb = evalSplitStats(b, "dev");
    if (sb.r5 !== sa.r5) return sb.r5 - sa.r5;
    return sb.h1 - sa.h1;
  })[0];
  const bestHeld = evalSplitStats(bestDevExp, "heldout");
  const bestAll = evalSplitStats(bestDevExp, "all");
  console.log(
    `[Exploratory, post-hoc, not part of the frozen system] Best on dev: ${bestDevExp} | heldout (n=${bestHeld.n}): Recall@5=${bestHeld.r5.toFixed(4)}, Hit@1=${bestHeld.h1.toFixed(4)} | all (n=${bestAll.n}): Recall@5=${bestAll.r5.toFixed(4)}, Hit@1=${bestAll.h1.toFixed(4)}`
  );

  // Generate results/REPORT_FACTS.md
  const articlesCount = (JSON.parse(fs.readFileSync(ARTICLES_PATH, "utf-8")) as unknown[]).length;
  const ruleFiles = ["applicability.json", "time_limits.json", "checklists.json"];
  const ruleLevelCounts: Record<string, number> = { unreviewed: 0, auto_checked: 0, human_verified: 0 };
  for (const rf of ruleFiles) {
    const arr = JSON.parse(fs.readFileSync(path.join("data/rules", rf), "utf-8")) as { verified_level?: string }[];
    for (const r of arr) {
      const lv = r.verified_level ?? "unreviewed";
      ruleLevelCounts[lv] = (ruleLevelCounts[lv] ?? 0) + 1;
    }
  }
  const labelStatusCounts: Record<string, number> = {};
  for (const s of scenarios) {
    const st = s.label_status ?? "draft";
    labelStatusCounts[st] = (labelStatusCounts[st] ?? 0) + 1;
  }

  const labelCheckPath = path.resolve(process.cwd(), "data/eval/label_check.json");
  const labelCheckInfo = fs.existsSync(labelCheckPath)
    ? (JSON.parse(fs.readFileSync(labelCheckPath, "utf-8")) as {
        method: string;
        model: string;
        counts: Record<string, number>;
        results: { id: string; comparison: string; consensus_articles: number[] }[];
      })
    : { method: "not run", model: GENERATION_MODEL, counts: {}, results: [] };

  const factsLines: string[] = [
    "# HigLeSira Evaluation Report Facts",
    "",
    `- **Generated at:** ${new Date().toISOString()}`,
    `- **Law corpus:** ${articlesCount} articles, ${chunks.length} chunks`,
    `- **Models:** Generation=\`${GENERATION_MODEL}\`, Embedding=\`${EMBEDDING_MODEL}\``,
    `- **Independent label check:** method="${labelCheckInfo.method}", model=\`${labelCheckInfo.model}\`, counts=${JSON.stringify(labelCheckInfo.counts)}`,
    `- **Rules verification levels:** ${JSON.stringify(ruleLevelCounts)}`,
    `- **Scenario counts:** total=${scenarios.length}, dev=${scenarios.filter((s) => s.split === "dev").length}, heldout=${scenarios.filter((s) => s.split === "heldout").length}, by label_status=${JSON.stringify(labelStatusCounts)}`,
    "",
    "## Summary Metrics (all label scopes & splits)",
    "",
    "| Label Scope | Split | Version | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Fabricated (95% CI) | Unsupported Ctx | Outside Gold | Removed | Applicability (95% CI) | Deadline Acc | Avg Cited | Avg Gold | Avg Latency (ms) | Avg Tokens |",
    "| :--- | :--- | :--- | ---: | :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- | :--- | ---: | ---: | ---: | ---: |",
  ];
  for (const r of summaryRows) {
    factsLines.push(
      `| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} (${r[5]}–${r[6]}) | ${r[7]} (${r[8]}–${r[9]}) | ${r[10]} (${r[11]}–${r[12]}) | ${r[13]} (${r[14]}–${r[15]}) | ${r[16]} | ${r[17]} | ${r[18]} | ${r[19]} (${r[20]}–${r[21]}) | ${r[22]} | ${r[23]} | ${r[24]} | ${r[25]} | ${r[26]} |`
    );
  }

  factsLines.push("", "## By-Topic Breakdown (V1, V2, V3)", "");
  for (const scope of ["all", "checked"] as const) {
    factsLines.push(
      `### By-Topic (${scope} scope)`,
      "",
      "| Topic | Version | n | Article Hit | Recall | Applicability |",
      "| :--- | :--- | ---: | ---: | ---: | ---: |"
    );
    for (const r of byTopicRows.filter((row) => row[0] === scope)) {
      factsLines.push(`| ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} | ${r[5]} | ${r[6]} |`);
    }
    factsLines.push("");
  }

  factsLines.push("## Paired Statistical Tests", "", ...pairedTestLines);

  factsLines.push(
    "## Retrieval Ablation (Frozen System, No Generation)",
    "",
    "| Label Scope | Method | n | Recall@5 | Hit@1 |",
    "| :--- | :--- | ---: | ---: | ---: |"
  );
  for (const r of ablationRows) {
    factsLines.push(`| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} |`);
  }

  factsLines.push(
    "",
    "## Exploratory Retrieval-Only Ablation (exploratory, post-hoc, not part of the frozen system)",
    "",
    "Selected best setting on `dev` only (`Recall@5`, tie-break `Hit@1`), then evaluated once on `heldout` and `all`.",
    "",
    "| Setting | Dev n | Dev Recall@5 | Dev Hit@1 |",
    "| :--- | ---: | ---: | ---: |"
  );
  for (const m of expModes) {
    const s = evalSplitStats(m, "dev");
    factsLines.push(`| ${m} | ${s.n} | ${s.r5.toFixed(4)} | ${s.h1.toFixed(4)} |`);
  }
  factsLines.push(
    "",
    `- **Best setting on dev (exploratory, post-hoc, not part of the frozen system):** \`${bestDevExp}\``,
    `- **Heldout (n=${bestHeld.n}):** Recall@5 = ${bestHeld.r5.toFixed(4)}, Hit@1 = ${bestHeld.h1.toFixed(4)}`,
    `- **All (n=${bestAll.n}):** Recall@5 = ${bestAll.r5.toFixed(4)}, Hit@1 = ${bestAll.h1.toFixed(4)}`
  );

  fs.writeFileSync(path.join(RESULTS_DIR, "REPORT_FACTS.md"), factsLines.join("\n") + "\n", "utf-8");

  // results/tables.md
  const tablesLines = [
    "# Ready-to-Paste Evaluation Tables",
    "",
    "## Table 1: Main Metrics (All Labelled Scenarios, Split = all)",
    "",
    "| Version | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Fabricated Rate (95% CI) | Applicability Acc | Deadline Acc | Removed |",
    "| :--- | ---: | :--- | :--- | :--- | :--- | ---: | :--- | ---: |",
  ];
  for (const r of summaryRows.filter((row) => row[0] === "all" && row[1] === "all")) {
    tablesLines.push(
      `| ${r[2]} | ${r[3]} | ${r[4]} (${r[5]}–${r[6]}) | ${r[7]} (${r[8]}–${r[9]}) | ${r[10]} (${r[11]}–${r[12]}) | ${r[13]} (${r[14]}–${r[15]}) | ${r[19]} | ${r[22]} | ${r[18]} |`
    );
  }
  tablesLines.push("", "## Table 2: Retrieval Ablation (All Labelled Scenarios)", "", "| Method | n | Recall@5 | Hit@1 |", "| :--- | ---: | ---: | ---: |");
  for (const r of ablationRows.filter((row) => row[0] === "all")) {
    tablesLines.push(`| ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} |`);
  }
  fs.writeFileSync(path.join(RESULTS_DIR, "tables.md"), tablesLines.join("\n") + "\n", "utf-8");

  // results/error_analysis.md with computed cause categories + count table
  const lcById = new Map(labelCheckInfo.results.map((x) => [x.id, x]));
  type ErrorCat =
    | "retrieval_miss"
    | "verifier_removed"
    | "wrong_gate"
    | "label_disputed"
    | "over_citation"
    | "other"
    | "none";

  function classifyError(
    scn: EvalScenario,
    row: ScenarioMetrics,
    raw: PipelineResult,
    v: PipelineVersion
  ): ErrorCat {
    const gold = scn.gold_articles;
    const cited = citedArticlesFromAnswer(raw.answer);
    const citedSet = new Set(cited);

    if (row.applicability_accuracy === 0) return "wrong_gate";

    if (v === "v3" && raw.pre_verification_answer) {
      const preCited = new Set(citedArticlesFromAnswer(raw.pre_verification_answer));
      if (gold.some((g) => preCited.has(g) && !citedSet.has(g))) {
        return "verifier_removed";
      }
    }

    if (v !== "v1") {
      const retSet = new Set(raw.retrieved_articles ?? []);
      if (gold.some((g) => !retSet.has(g))) {
        return "retrieval_miss";
      }
    }

    const lc = lcById.get(scn.id);
    if (
      lc &&
      (lc.comparison === "partial" || lc.comparison === "conflict") &&
      lc.consensus_articles.some((ca) => citedSet.has(ca)) &&
      row.recall < 1
    ) {
      return "label_disputed";
    }

    if (row.recall === 1 && row.precision < 1) return "over_citation";
    if (row.recall === 1 && row.precision === 1 && row.applicability_accuracy === 1) return "none";
    return "other";
  }

  const catOrder: Exclude<ErrorCat, "none">[] = [
    "retrieval_miss",
    "over_citation",
    "wrong_gate",
    "verifier_removed",
    "label_disputed",
    "other",
  ];
  const catCounts: Record<PipelineVersion, Record<string, number>> = {
    v1: {},
    v2: {},
    v3: {},
  };
  for (const v of ["v1", "v2", "v3"] as const) {
    for (const c of catOrder) catCounts[v][c] = 0;
    for (const scn of scenarios) {
      const row = perScenarioRows.find((r) => r.id === scn.id && r.version === v)!;
      const raw = rawByKey.get(`${v}:${scn.id}`)!;
      const cat = classifyError(scn, row, raw, v);
      if (cat !== "none") catCounts[v][cat] += 1;
    }
  }

  const errLines = [
    "# Error Analysis",
    "",
    "## Cause Category Counts by Version (all 46 scenarios)",
    "",
    "| Cause Category | V1 | V2 | V3 |",
    "| :--- | ---: | ---: | ---: |",
  ];
  for (const c of catOrder) {
    errLines.push(`| ${c} | ${catCounts.v1[c]} | ${catCounts.v2[c]} | ${catCounts.v3[c]} |`);
  }
  errLines.push("");

  const scnById = new Map(scenarios.map((s) => [s.id, s]));

  // 8 worst V3 scenarios (by recall, then precision)
  const v3Worst8 = perScenarioRows
    .filter((r) => r.version === "v3")
    .sort((a, b) => {
      if (a.recall !== b.recall) return a.recall - b.recall;
      if (a.precision !== b.precision) return a.precision - b.precision;
      return a.id.localeCompare(b.id);
    })
    .slice(0, 8);

  errLines.push("## 8 Worst V3 Scenarios (by recall, then precision)", "");
  for (const row of v3Worst8) {
    const scn = scnById.get(row.id)!;
    const raw = rawByKey.get(`v3:${row.id}`)!;
    const cited = citedArticlesFromAnswer(raw.answer);
    const cat = classifyError(scn, row, raw, "v3");
    const reasons = raw.verifier_report.details
      .filter((d) => !d.passed)
      .flatMap((d) => d.reasons);
    errLines.push(`### ${row.id} (${row.topic}, ${row.split}) — \`${cat}\``);
    errLines.push(`- **Question:** ${scn.question}`);
    errLines.push(`- **Gold articles:** [${scn.gold_articles.join(", ")}]`);
    errLines.push(`- **Cited articles:** [${cited.join(", ")}]`);
    errLines.push(`- **Recall:** ${row.recall.toFixed(2)} | **Precision:** ${row.precision.toFixed(2)} | **Category:** ${cat}`);
    errLines.push(`- **Verifier reasons:** ${reasons.length > 0 ? reasons.join("; ") : "None"}`);
    errLines.push("");
  }

  // Scenarios where V3 article_hit < V2 article_hit
  errLines.push("## Scenarios Where V3 Article Hit < V2 Article Hit", "");
  let hitLossCount = 0;
  for (const scn of scenarios) {
    const r2 = perScenarioRows.find((r) => r.id === scn.id && r.version === "v2")!;
    const r3 = perScenarioRows.find((r) => r.id === scn.id && r.version === "v3")!;
    if (r3.article_hit < r2.article_hit) {
      hitLossCount += 1;
      const raw3 = rawByKey.get(`v3:${scn.id}`)!;
      const cited3 = citedArticlesFromAnswer(raw3.answer);
      const cat = classifyError(scn, r3, raw3, "v3");
      const reasons = raw3.verifier_report.details
        .filter((d) => !d.passed)
        .flatMap((d) => d.reasons);
      errLines.push(
        `- **${scn.id}** (${scn.topic}, ${scn.split}) — \`${cat}\` | Gold: [${scn.gold_articles.join(", ")}] | V3 cited: [${cited3.join(", ")}] | Verifier reasons: ${reasons.length > 0 ? reasons.join("; ") : "None"}`
      );
    }
  }
  if (hitLossCount === 0) errLines.push("None.");

  fs.writeFileSync(path.join(RESULTS_DIR, "error_analysis.md"), errLines.join("\n") + "\n", "utf-8");
  console.log("Wrote summary.csv, per_scenario.csv, by_topic.csv, ablation.csv, REPORT_FACTS.md, tables.md, error_analysis.md");
}

main().catch((err: unknown) => {
  console.error("Eval failed:", err);
  process.exit(1);
});
