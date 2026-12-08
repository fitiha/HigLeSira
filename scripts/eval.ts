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
  version: string;
  topic: string;
  article_hit: number;
  recall: number;
  precision: number;
  hallucination_rate: number;
  applicability_accuracy: number;
  deadline_accuracy: number | null;
  latency_ms: number;
  tokens: number;
}

const SCENARIOS_PATH = path.resolve(process.cwd(), "data/eval/scenarios.json");
const CHUNKS_PATH = path.resolve(process.cwd(), "data/processed/chunks.json");
const EMBEDDINGS_PATH = path.resolve(process.cwd(), "data/processed/embeddings.json");
const RESULTS_DIR = path.resolve(process.cwd(), "results");

function parseArgs(): { limit: number | null; estimateOnly: boolean } {
  const args = process.argv.slice(2);
  let limit: number | null = null;
  let estimateOnly = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--limit" && args[i + 1]) {
      limit = Number(args[i + 1]);
      i++;
    } else if (args[i] === "--estimate-only") {
      estimateOnly = true;
    }
  }
  return { limit, estimateOnly };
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
  verifierHallucinated: number,
  verifierTotal: number,
  latencyMs: number,
  tokens: number
): ScenarioMetrics {
  const cited = citedArticlesFromAnswer(ans);
  const gold = new Set(scn.gold_articles);
  const hits = cited.filter((a) => gold.has(a));

  const article_hit = hits.length > 0 ? 1 : 0;
  const recall = gold.size > 0 ? hits.length / gold.size : 1;
  const precision = cited.length > 0 ? hits.length / cited.length : 0;
  const hallucination_rate =
    verifierTotal > 0 ? verifierHallucinated / verifierTotal : 0;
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
    version: versionLabel,
    topic: scn.topic,
    article_hit,
    recall,
    precision,
    hallucination_rate,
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

function exactMcNemarPValue(v3Hits: number[], v2Hits: number[]): number {
  let b = 0; // v3=1, v2=0
  let c = 0; // v3=0, v2=1
  for (let i = 0; i < v3Hits.length; i++) {
    if (v3Hits[i] === 1 && v2Hits[i] === 0) b++;
    if (v3Hits[i] === 0 && v2Hits[i] === 1) c++;
  }
  const n = b + c;
  if (n === 0) return 1.0;
  const k = Math.min(b, c);
  // Two-sided exact binomial p-value for p=0.5
  let cdf = 0;
  let comb = 1;
  for (let i = 0; i <= k; i++) {
    if (i > 0) comb = (comb * (n - i + 1)) / i;
    cdf += comb * Math.pow(0.5, n);
  }
  return Math.min(1.0, 2 * cdf);
}

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const esc = (v: string | number | null) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [
    headers.join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\n") + "\n";
}

async function main(): Promise<void> {
  const { limit, estimateOnly } = parseArgs();
  const allScenarios = JSON.parse(
    fs.readFileSync(SCENARIOS_PATH, "utf-8")
  ) as EvalScenario[];
  const scenarios = limit ? allScenarios.slice(0, limit) : allScenarios;

  const estGenCalls = scenarios.length * 4;
  const estEmbedCalls = scenarios.length * 3;
  console.log("=== API CALL & FREE-TIER QUOTA ESTIMATE ===");
  console.log(`Scenarios to evaluate: ${scenarios.length}`);
  console.log(`Generation model (${GENERATION_MODEL}): worst-case ~${estGenCalls} uncached calls`);
  console.log(`Embedding model (${EMBEDDING_MODEL}): worst-case ~${estEmbedCalls} uncached query calls (free tier: 100 RPM, 1,000 RPD)`);
  console.log("Note: Disk cache (data/cache/) and resumable results/raw/ skip any previously completed calls.");
  console.log("Free-tier generation RPD varies dynamically by project in Google AI Studio; check https://aistudio.google.com/rate-limit before large runs.");

  if (estimateOnly) return;

  const versions: PipelineVersion[] = ["v1", "v2", "v3"];
  const rawByVersion: Record<string, PipelineResult[]> = { v1: [], v2: [], v3: [] };
  const perScenarioRows: ScenarioMetrics[] = [];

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
      rawByVersion[v].push(res);

      perScenarioRows.push(
        computeMetrics(
          scn,
          v,
          res.answer,
          res.verifier_report.hallucinated_citations,
          res.verifier_report.total_citations,
          res.latency_ms,
          res.tokens.total_tokens
        )
      );

      // Verifier ablation from saved V3 pre-verification output
      if (v === "v3" && res.pre_verification_answer) {
        const preRep = verifyAnswerCitations(res.pre_verification_answer, {
          retrievedArticles: res.retrieved_articles,
          checkRetrievedContext: true,
        });
        perScenarioRows.push(
          computeMetrics(
            scn,
            "v3_pre_verifier",
            res.pre_verification_answer,
            preRep.hallucinated_citations,
            preRep.total_citations,
            res.latency_ms,
            res.tokens.total_tokens
          )
        );
      }
    }
  }

  // Write per_scenario.csv
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(RESULTS_DIR, "per_scenario.csv"),
    toCsv(
      [
        "id",
        "version",
        "topic",
        "article_hit",
        "recall",
        "precision",
        "hallucination_rate",
        "applicability_accuracy",
        "deadline_accuracy",
        "latency_ms",
        "tokens",
      ],
      perScenarioRows.map((r) => [
        r.id,
        r.version,
        r.topic,
        r.article_hit,
        r.recall.toFixed(4),
        r.precision.toFixed(4),
        r.hallucination_rate.toFixed(4),
        r.applicability_accuracy,
        r.deadline_accuracy !== null ? r.deadline_accuracy : "",
        r.latency_ms,
        r.tokens,
      ])
    ),
    "utf-8"
  );

  // Write summary.csv with bootstrap 95% CIs
  const allVersions = ["v1", "v2", "v3_pre_verifier", "v3"];
  const summaryRows: (string | number | null)[][] = [];
  for (const v of allVersions) {
    const rows = perScenarioRows.filter((r) => r.version === v);
    const [hitM, hitLo, hitHi] = bootstrapCI(rows.map((r) => r.article_hit));
    const [recM, recLo, recHi] = bootstrapCI(rows.map((r) => r.recall));
    const [precM, precLo, precHi] = bootstrapCI(rows.map((r) => r.precision));
    const [halM, halLo, halHi] = bootstrapCI(rows.map((r) => r.hallucination_rate));
    const [appM, appLo, appHi] = bootstrapCI(rows.map((r) => r.applicability_accuracy));
    const dlVals = rows.map((r) => r.deadline_accuracy).filter((x): x is number => x !== null);
    const [dlM] = bootstrapCI(dlVals);
    const avgLat = rows.reduce((s, r) => s + r.latency_ms, 0) / Math.max(1, rows.length);
    const avgTok = rows.reduce((s, r) => s + r.tokens, 0) / Math.max(1, rows.length);

    summaryRows.push([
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
      halM.toFixed(4),
      halLo.toFixed(4),
      halHi.toFixed(4),
      appM.toFixed(4),
      appLo.toFixed(4),
      appHi.toFixed(4),
      dlVals.length > 0 ? dlM.toFixed(4) : "",
      Math.round(avgLat),
      Math.round(avgTok),
    ]);
  }
  fs.writeFileSync(
    path.join(RESULTS_DIR, "summary.csv"),
    toCsv(
      [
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
        "hallucination_mean",
        "hallucination_ci_low",
        "hallucination_ci_high",
        "applicability_mean",
        "applicability_ci_low",
        "applicability_ci_high",
        "deadline_accuracy_mean",
        "avg_latency_ms",
        "avg_tokens",
      ],
      summaryRows
    ),
    "utf-8"
  );

  // By topic CSV
  const topics = Array.from(new Set(perScenarioRows.map((r) => r.topic)));
  const byTopicRows: (string | number | null)[][] = [];
  for (const t of topics) {
    for (const v of ["v1", "v2", "v3"]) {
      const rows = perScenarioRows.filter((r) => r.topic === t && r.version === v);
      if (rows.length === 0) continue;
      const hit = rows.reduce((s, r) => s + r.article_hit, 0) / rows.length;
      const app = rows.reduce((s, r) => s + r.applicability_accuracy, 0) / rows.length;
      const hal = rows.reduce((s, r) => s + r.hallucination_rate, 0) / rows.length;
      byTopicRows.push([t, v, rows.length, hit.toFixed(4), app.toFixed(4), hal.toFixed(4)]);
    }
  }
  fs.writeFileSync(
    path.join(RESULTS_DIR, "by_topic.csv"),
    toCsv(
      ["topic", "version", "n", "article_hit", "applicability_accuracy", "hallucination_rate"],
      byTopicRows
    ),
    "utf-8"
  );

  // Exact McNemar test V3 vs V2
  const v3Hits = perScenarioRows.filter((r) => r.version === "v3").map((r) => r.article_hit);
  const v2Hits = perScenarioRows.filter((r) => r.version === "v2").map((r) => r.article_hit);
  const pVal = exactMcNemarPValue(v3Hits, v2Hits);
  console.log(`\nExact McNemar test (V3 vs V2 article_hit, n=${scenarios.length}): p = ${pVal.toFixed(4)} (Note: n is small; interpret with caution.)`);

  // Retrieval-level ablation (no generation)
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

  const ablationStats: Record<string, { r5: number[]; h1: number[] }> = {};
  for (const m of ablationModes) ablationStats[m] = { r5: [], h1: [] };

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

    const dedupeTop5 = (arts: number[]) => {
      const s: number[] = [];
      for (const a of arts) {
        if (!s.includes(a)) s.push(a);
        if (s.length >= 5) break;
      }
      return s;
    };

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
    }
  }

  const ablationRows = ablationModes.map((m) => {
    const r5Mean = ablationStats[m].r5.reduce((a, b) => a + b, 0) / Math.max(1, scenarios.length);
    const h1Mean = ablationStats[m].h1.reduce((a, b) => a + b, 0) / Math.max(1, scenarios.length);
    return [m, scenarios.length, r5Mean.toFixed(4), h1Mean.toFixed(4)];
  });
  fs.writeFileSync(
    path.join(RESULTS_DIR, "ablation.csv"),
    toCsv(["method", "n", "recall_at_5", "hit_at_1"], ablationRows),
    "utf-8"
  );

  console.log("Wrote results/summary.csv, per_scenario.csv, by_topic.csv, ablation.csv");
}

main().catch((err: unknown) => {
  console.error("Eval failed:", err);
  process.exit(1);
});
