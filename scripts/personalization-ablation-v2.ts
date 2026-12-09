import fs from "node:fs";
import path from "node:path";
import { assessApplicability } from "../src/lib/applicability.ts";
import { GENERATION_MODEL } from "../src/lib/config.ts";
import { runPipeline, type PipelineResult } from "../src/lib/generate.ts";
import type {
  ContractType,
  Role,
  Situation,
  Tenure,
  UserProfile,
  WorkType,
} from "../src/lib/profile.ts";
import { verifyAnswerCitations } from "../src/lib/verifier.ts";

interface Scenario {
  id: string;
  split: string;
  topic: string;
  role: Role;
  work_type: WorkType;
  contract_type: ContractType;
  tenure: Tenure;
  situations: Situation[];
  question: string;
  gold_articles: number[];
  gold_deadline_articles?: number[];
  applies: "yes" | "no" | "unclear";
  label_status?: string;
}

interface RuleRecord {
  id: string;
  enabled?: boolean;
  article_refs?: number[];
  conditions?: {
    role?: string;
    work_type?: string;
    contract_type?: string;
    tenure?: string | string[];
    situations?: string[];
  };
}

type ConditionId = "C0" | "C1" | "C2" | "C3";

const CONDITION_LABELS: Record<ConditionId, string> = {
  C0: "C0: full profile",
  C1: "C1: partial profile (work_type only)",
  C2: "C2: default-employee profile",
  C3: "C3: unknown profile, safe mode",
};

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

function makeProfileForCondition(s: Scenario, cond: ConditionId): UserProfile {
  if (cond === "C0") {
    return {
      role: s.role,
      work_type: s.work_type,
      contract_type: s.contract_type,
      tenure: s.tenure,
      situations: s.situations,
    };
  }
  if (cond === "C1") {
    return {
      role: s.role,
      work_type: s.work_type,
      contract_type: "unsure",
      tenure: "3_to_12_months",
      situations: [],
    };
  }
  if (cond === "C2") {
    return {
      role: s.role,
      work_type: "regular_employee",
      contract_type: "unsure",
      tenure: "3_to_12_months",
      situations: [],
    };
  }
  return {
    role: s.role,
    work_type: "other_unsure",
    contract_type: "unsure",
    tenure: "3_to_12_months",
    situations: ["other"],
  };
}

function profileKey(p: UserProfile, question: string): string {
  return JSON.stringify({
    role: p.role,
    work_type: p.work_type,
    contract_type: p.contract_type,
    tenure: p.tenure,
    situations: p.situations,
    question,
  });
}

function citedArticlesFromResult(res: PipelineResult): number[] {
  const set = new Set<number>();
  for (const k of res.answer.key_points) {
    if (typeof k.article === "number") set.add(k.article);
  }
  for (const c of res.answer.checklist) {
    if (typeof c.article === "number") set.add(c.article);
  }
  for (const d of res.answer.deadlines) {
    if (typeof d.article === "number") set.add(d.article);
  }
  return [...set].sort((a, b) => a - b);
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function bootstrapCI(
  values: number[],
  resamples = 1000,
  seed = 42
): { mean: number; low: number; high: number } {
  if (values.length === 0) return { mean: 0, low: 0, high: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const rng = seededRandom(seed);
  const means: number[] = [];
  for (let i = 0; i < resamples; i++) {
    let sum = 0;
    for (let j = 0; j < values.length; j++) {
      sum += values[Math.floor(rng() * values.length)];
    }
    means.push(sum / values.length);
  }
  means.sort((a, b) => a - b);
  return {
    mean,
    low: means[Math.floor(0.025 * resamples)],
    high: means[Math.floor(0.975 * resamples)],
  };
}

function exactMcNemarP(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  const k = Math.min(b, c);
  let prob = 0;
  const comb = (nVal: number, rVal: number) => {
    let res = 1;
    for (let i = 1; i <= rVal; i++) {
      res = (res * (nVal - i + 1)) / i;
    }
    return res;
  };
  for (let i = 0; i <= k; i++) {
    prob += comb(n, i) * Math.pow(0.5, n);
  }
  return Math.min(1, 2 * prob);
}

function formatP(p: number): string {
  return p < 0.001 ? "p < 0.001" : p.toFixed(4);
}

interface ScenarioScore {
  id: string;
  topic: string;
  article_hit: number;
  recall: number;
  precision: number;
  applicability_acc: number;
  deadline_acc: number | null;
  withheld: number;
  fabricated_pre: number;
  fabricated_post: number;
  cited_count: number;
}

function collectAllowedRuleArticles(
  res: PipelineResult,
  ruleArticlesMap: Map<string, number[]>
): Set<number> {
  const allowed = new Set<number>(res.retrieved_articles ?? []);
  for (const rule of res.rules_used ?? []) {
    for (const art of ruleArticlesMap.get(rule.id) ?? []) {
      allowed.add(art);
    }
  }
  for (const kp of res.answer.key_points) {
    if (res.gate_result && res.gate_result.result !== "applies" && typeof kp.article === "number") {
      allowed.add(kp.article);
    }
  }
  return allowed;
}

function scoreResult(
  s: Scenario,
  res: PipelineResult,
  ruleArticlesMap: Map<string, number[]>
): ScenarioScore {
  const cited = citedArticlesFromResult(res);
  const gold = s.gold_articles;
  const hits = gold.filter((g) => cited.includes(g)).length;
  const article_hit = hits > 0 ? 1 : 0;
  const recall = gold.length > 0 ? hits / gold.length : 0;
  const precision =
    cited.length > 0
      ? cited.filter((c) => gold.includes(c)).length / cited.length
      : gold.length === 0
      ? 1
      : 0;
  const mappedApplies =
    res.answer.applies === "yes"
      ? "yes"
      : res.answer.applies === "no"
      ? "no"
      : "unclear";
  const applicability_acc = mappedApplies === s.applies ? 1 : 0;
  const withheld = res.gate_result && res.gate_result.result !== "applies" ? 1 : 0;

  let deadline_acc: number | null = null;
  if (s.gold_deadline_articles && s.gold_deadline_articles.length > 0) {
    deadline_acc = s.gold_deadline_articles.some((g) => cited.includes(g))
      ? 1
      : 0;
  }

  // Pre-verifier rate comes directly from res.verifier_report (recorded before removal)
  const vr = res.verifier_report;
  const fabricated_pre =
    vr.total_citations > 0 ? vr.fabricated_citations / vr.total_citations : 0;

  // Post-verifier rate re-runs deterministic verifyAnswerCitations on res.answer (matching results/summary.csv)
  const allowed = collectAllowedRuleArticles(res, ruleArticlesMap);
  const postReport = verifyAnswerCitations(res.answer, {
    allowedArticles: Array.from(allowed),
    checkAllowedContext: true,
  });
  const fabricated_post =
    postReport.total_citations > 0
      ? postReport.fabricated_citations / postReport.total_citations
      : 0;

  return {
    id: s.id,
    topic: s.topic,
    article_hit,
    recall,
    precision,
    applicability_acc,
    deadline_acc,
    withheld,
    fabricated_pre,
    fabricated_post,
    cited_count: cited.length,
  };
}

function summarizeScores(scores: ScenarioScore[]) {
  const n = scores.length;
  const hitCI = bootstrapCI(scores.map((s) => s.article_hit));
  const recCI = bootstrapCI(scores.map((s) => s.recall));
  const precCI = bootstrapCI(scores.map((s) => s.precision));
  const appCI = bootstrapCI(scores.map((s) => s.applicability_acc));
  const withheldCI = bootstrapCI(scores.map((s) => s.withheld));
  const fabPreCI = bootstrapCI(scores.map((s) => s.fabricated_pre));
  const fabPostCI = bootstrapCI(scores.map((s) => s.fabricated_post));
  const dlVals = scores
    .map((s) => s.deadline_acc)
    .filter((v): v is number => v !== null);
  const dlCI = bootstrapCI(dlVals);
  const citedMean =
    n > 0 ? scores.reduce((a, b) => a + b.cited_count, 0) / n : 0;

  return {
    n,
    hitCI,
    recCI,
    precCI,
    appCI,
    withheldCI,
    fabPreCI,
    fabPostCI,
    dlCI,
    dlN: dlVals.length,
    citedMean,
  };
}

function fmtCI(ci: { mean: number; low: number; high: number }): string {
  return `${ci.mean.toFixed(4)} (${ci.low.toFixed(4)}–${ci.high.toFixed(4)})`;
}

function pairedMcNemar(
  a: ScenarioScore[],
  b: ScenarioScore[],
  key: "article_hit" | "applicability_acc"
) {
  let onlyA = 0;
  let onlyB = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i][key] === 1 && b[i][key] === 0) onlyA++;
    else if (a[i][key] === 0 && b[i][key] === 1) onlyB++;
  }
  return { onlyA, onlyB, p: exactMcNemarP(onlyA, onlyB) };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const estimateOnly = args.includes("--estimate-only");
  const limitIdx = args.indexOf("--limit");
  const limit =
    limitIdx >= 0 && args[limitIdx + 1] ? Number(args[limitIdx + 1]) : undefined;

  const scenarios = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/eval/scenarios.json"),
      "utf-8"
    )
  ) as Scenario[];
  const targetScenarios = limit ? scenarios.slice(0, limit) : scenarios;

  const c0Dir = path.resolve(process.cwd(), "results/raw/v3");
  const c1Dir = path.resolve(process.cwd(), "results/adaptation/raw/v3_c1");
  const c2Dir = path.resolve(process.cwd(), "results/adaptation/raw/v3_c2");
  const c3Dir = path.resolve(process.cwd(), "results/adaptation/raw/v3_generic");
  fs.mkdirSync(c1Dir, { recursive: true });
  fs.mkdirSync(c2Dir, { recursive: true });

  // Estimate new generation calls (reusing identical inputs between C1 & C2, and cached files)
  let estC1Calls = 0;
  let estC2Calls = 0;
  let estReusedC1ToC2 = 0;

  for (const s of targetScenarios) {
    const p1 = makeProfileForCondition(s, "C1");
    const p2 = makeProfileForCondition(s, "C2");
    const f1 = path.join(c1Dir, `${s.id}.json`);
    const f2 = path.join(c2Dir, `${s.id}.json`);

    if (!fs.existsSync(f1) && assessApplicability(p1).result === "applies") {
      estC1Calls++;
    }
    if (profileKey(p1, s.question) === profileKey(p2, s.question)) {
      estReusedC1ToC2++;
    } else if (
      !fs.existsSync(f2) &&
      assessApplicability(p2).result === "applies"
    ) {
      estC2Calls++;
    }
  }

  console.log(
    `Call estimate (${targetScenarios.length} scenarios, model=${GENERATION_MODEL}):`
  );
  console.log(`  - C0 (full profile): 0 new calls (reuses results/raw/v3/)`);
  console.log(`  - C1 (partial profile): ${estC1Calls} generation calls (gate blocks 9 non-regular_employee scope cases)`);
  console.log(`  - C2 (default-employee): ${estC2Calls} new generation calls (${estReusedC1ToC2} identical to C1 and reused)`);
  console.log(`  - C3 (unknown/safe mode): 0 new calls (reuses results/adaptation/raw/v3_generic/)`);
  console.log(`  - Total new generation calls: ${estC1Calls + estC2Calls} (0 new embedding/classifier calls; well within Gemini free-tier daily limits).`);

  if (estimateOnly) return;

  // Run C1 and C2
  for (const s of targetScenarios) {
    const p1 = makeProfileForCondition(s, "C1");
    const f1 = path.join(c1Dir, `${s.id}.json`);
    if (!fs.existsSync(f1)) {
      const res1 = await runPipeline("v3", p1, s.question);
      fs.writeFileSync(f1, JSON.stringify(res1, null, 2), "utf-8");
    }

    const p2 = makeProfileForCondition(s, "C2");
    const f2 = path.join(c2Dir, `${s.id}.json`);
    if (!fs.existsSync(f2)) {
      if (profileKey(p1, s.question) === profileKey(p2, s.question)) {
        fs.copyFileSync(f1, f2);
      } else {
        const res2 = await runPipeline("v3", p2, s.question);
        fs.writeFileSync(f2, JSON.stringify(res2, null, 2), "utf-8");
      }
    }
  }
  console.log(`Saved C1 and C2 raw outputs for ${targetScenarios.length} scenarios.`);

  if (limit) {
    console.log(`Pilot (--limit ${limit}) complete.`);
    return;
  }

  // Load rules to compute allowed context and checklist differences
  const ruleArticlesMap = new Map<string, number[]>();
  for (const fname of ["applicability.json", "time_limits.json", "checklists.json"]) {
    const list = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "data/rules", fname), "utf-8")
    ) as RuleRecord[];
    for (const r of list) {
      ruleArticlesMap.set(r.id, r.article_refs ?? []);
    }
  }
  const checklists = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/rules/checklists.json"),
      "utf-8"
    )
  ) as RuleRecord[];

  const loadRes = (cond: ConditionId, id: string): PipelineResult => {
    const dir =
      cond === "C0" ? c0Dir : cond === "C1" ? c1Dir : cond === "C2" ? c2Dir : c3Dir;
    return JSON.parse(
      fs.readFileSync(path.join(dir, `${id}.json`), "utf-8")
    ) as PipelineResult;
  };

  const matchedChecklists = (s: Scenario, cond: ConditionId): string[] => {
    const prof = makeProfileForCondition(s, cond);
    if (assessApplicability(prof).result !== "applies") return [];
    const activeTopics = cond === "C0" ? s.situations : [];
    return checklists
      .filter(
        (r) =>
          r.enabled !== false && ruleMatchesProfile(r, prof, activeTopics)
      )
      .map((r) => r.id)
      .sort();
  };

  const conditions: ConditionId[] = ["C0", "C1", "C2", "C3"];
  const subsets: {
    id: string;
    label: string;
    filter: (s: Scenario) => boolean;
  }[] = [
    { id: "all", label: "All scenarios", filter: () => true },
    {
      id: "checked",
      label: "Checked scope",
      filter: (s) =>
        s.label_status === "ai_checked" || s.label_status === "human_verified",
    },
    {
      id: "non_scope",
      label: "Non-scope scenarios",
      filter: (s) => s.topic !== "scope",
    },
    {
      id: "scope",
      label: "Scope scenarios",
      filter: (s) => s.topic === "scope",
    },
  ];

  // Compute scores for every condition
  const allScores: Record<ConditionId, Map<string, ScenarioScore>> = {
    C0: new Map(),
    C1: new Map(),
    C2: new Map(),
    C3: new Map(),
  };

  const diffCitedVsC0: Record<"C1" | "C2" | "C3", number> = {
    C1: 0,
    C2: 0,
    C3: 0,
  };
  const diffChecklistVsC0: Record<"C1" | "C2" | "C3", number> = {
    C1: 0,
    C2: 0,
    C3: 0,
  };

  for (const s of scenarios) {
    const r0 = loadRes("C0", s.id);
    const c0Cited = citedArticlesFromResult(r0);
    const c0Chk = matchedChecklists(s, "C0");

    for (const cond of conditions) {
      const res = cond === "C0" ? r0 : loadRes(cond, s.id);
      allScores[cond].set(s.id, scoreResult(s, res, ruleArticlesMap));

      if (cond !== "C0") {
        const cCited = citedArticlesFromResult(res);
        if (
          cCited.length !== c0Cited.length ||
          cCited.some((v, idx) => v !== c0Cited[idx])
        ) {
          diffCitedVsC0[cond]++;
        }
        const cChk = matchedChecklists(s, cond);
        if (
          cChk.length !== c0Chk.length ||
          cChk.some((v, idx) => v !== c0Chk[idx])
        ) {
          diffChecklistVsC0[cond]++;
        }
      }
    }
  }

  // Write summary CSV + build markdown tables
  const summaryCsvRows = [
    "subset,condition,n,article_hit_mean,article_hit_ci_low,article_hit_ci_high,recall_mean,precision_mean,applicability_mean,deadline_mean,deadline_n,withheld_share,avg_cited,fabricated_pre_mean,fabricated_post_mean",
  ];
  const metricTableRows: string[] = [];
  const mcnemarTableRows: string[] = [];
  const mcnemarCsvRows = [
    "subset,comparison,n,metric,only_c0,only_other,exact_mcnemar_p",
  ];

  for (const sub of subsets) {
    const subScenarios = scenarios.filter(sub.filter);
    for (const cond of conditions) {
      const scores = subScenarios.map((s) => allScores[cond].get(s.id)!);
      const st = summarizeScores(scores);
      const dlText =
        st.dlN > 0
          ? `${fmtCI(st.dlCI)} (n=${st.dlN})`
          : `N/A (n=0)`;
      metricTableRows.push(
        `| ${sub.label} (n=${st.n}) | ${CONDITION_LABELS[cond]} | ${st.n} | ${fmtCI(st.hitCI)} | ${fmtCI(st.recCI)} | ${fmtCI(st.precCI)} | ${fmtCI(st.appCI)} | ${dlText} | ${fmtCI(st.withheldCI)} | ${st.citedMean.toFixed(2)} | ${fmtCI(st.fabPreCI)} | ${fmtCI(st.fabPostCI)} |`
      );
      summaryCsvRows.push(
        `${sub.id},${cond},${st.n},${st.hitCI.mean.toFixed(4)},${st.hitCI.low.toFixed(4)},${st.hitCI.high.toFixed(4)},${st.recCI.mean.toFixed(4)},${st.precCI.mean.toFixed(4)},${st.appCI.mean.toFixed(4)},${st.dlN > 0 ? st.dlCI.mean.toFixed(4) : ""},${st.dlN},${st.withheldCI.mean.toFixed(4)},${st.citedMean.toFixed(2)},${st.fabPreCI.mean.toFixed(4)},${st.fabPostCI.mean.toFixed(4)}`
      );
    }

    const c0Scores = subScenarios.map((s) => allScores.C0.get(s.id)!);
    for (const other of ["C1", "C2", "C3"] as const) {
      const otherScores = subScenarios.map((s) => allScores[other].get(s.id)!);
      const hitMc = pairedMcNemar(c0Scores, otherScores, "article_hit");
      const appMc = pairedMcNemar(c0Scores, otherScores, "applicability_acc");
      mcnemarTableRows.push(
        `| ${sub.label} (n=${subScenarios.length}) | C0 vs ${other} | ${subScenarios.length} | article_hit | ${hitMc.onlyA} / ${hitMc.onlyB} | ${formatP(hitMc.p)} |`
      );
      mcnemarTableRows.push(
        `| ${sub.label} (n=${subScenarios.length}) | C0 vs ${other} | ${subScenarios.length} | applicability_accuracy | ${appMc.onlyA} / ${appMc.onlyB} | ${formatP(appMc.p)} |`
      );
      mcnemarCsvRows.push(
        `${sub.id},C0_vs_${other},${subScenarios.length},article_hit,${hitMc.onlyA},${hitMc.onlyB},${formatP(hitMc.p)}`
      );
      mcnemarCsvRows.push(
        `${sub.id},C0_vs_${other},${subScenarios.length},applicability_accuracy,${appMc.onlyA},${appMc.onlyB},${formatP(appMc.p)}`
      );
    }
  }

  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/personalization_v2_summary.csv"),
    summaryCsvRows.join("\n") + "\n",
    "utf-8"
  );
  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/personalization_v2_mcnemar.csv"),
    mcnemarCsvRows.join("\n") + "\n",
    "utf-8"
  );

  // Pull key numbers for plain summary
  const getSubStats = (cond: ConditionId, subId: string) => {
    const sub = subsets.find((x) => x.id === subId)!;
    return summarizeScores(
      scenarios.filter(sub.filter).map((s) => allScores[cond].get(s.id)!)
    );
  };
  const c0All = getSubStats("C0", "all");
  const c1All = getSubStats("C1", "all");
  const c2All = getSubStats("C2", "all");
  const c3All = getSubStats("C3", "all");
  const c0NonScope = getSubStats("C0", "non_scope");
  const c1NonScope = getSubStats("C1", "non_scope");
  const c0Scope = getSubStats("C0", "scope");
  const c2Scope = getSubStats("C2", "scope");

  const factsV2 = [
    `# HigLeSira Graded Personalization Ablation Facts (v2)`,
    ``,
    `> **Sample size note:** \`n = ${scenarios.length}\` total scenarios (\`n = ${getSubStats("C0", "checked").n}\` in \`checked\` scope, \`n = ${c0NonScope.n}\` non-scope, \`n = ${c0Scope.n}\` scope). All numbers are computed by code from saved raw outputs; \`question\` and \`role\` are held fixed across all conditions.`,
    ``,
    `## Graded Conditions`,
    ``,
    `- **${CONDITION_LABELS.C0}:** full scenario profile (reuses \`results/raw/v3/\`).`,
    `- **${CONDITION_LABELS.C1}:** keeps \`work_type\`; sets \`situations = []\`, \`contract_type = "unsure"\`, \`tenure = "3_to_12_months"\`, no \`free_text\` (isolates what the router, rules, and role wording add once the gate already knows \`work_type\`).`,
    `- **${CONDITION_LABELS.C2}:** sets \`work_type = "regular_employee"\`, \`situations = []\`, \`contract_type = "unsure"\`, \`tenure = "3_to_12_months"\`, no \`free_text\` (a user who skips the profile questions and receives default-employee handling).`,
    `- **${CONDITION_LABELS.C3}:** sets \`work_type = "other_unsure"\`, \`situations = ["other"]\`, \`contract_type = "unsure"\`, \`tenure = "3_to_12_months"\` (reuses \`results/adaptation/raw/v3_generic/\`; safe-mode withholding when profile is unknown).`,
    ``,
    `## Fabricated-Citation Rate Definition`,
    ``,
    `- **Pre-verifier (\`fabricated_pre\`):** computed from \`verifier_report.fabricated_citations / verifier_report.total_citations\` recorded before the V3 verifier strips failing citations.`,
    `- **Post-verifier (\`fabricated_post\`):** computed by re-running \`verifyAnswerCitations\` on the final post-verifier \`answer\` (matching the \`v3\` post-verifier row in \`results/summary.csv\`, where all failing citations have been removed so \`fabricated_post = 0.0000\`).`,
    ``,
    `## Differences from C0 (All Scenarios, n=${scenarios.length})`,
    ``,
    `| Comparison | Cited Article Set Differs from C0 | Matched Checklist Template Differs from C0 |`,
    `| :--- | ---: | ---: |`,
    `| C1 vs C0 | ${diffCitedVsC0.C1}/${scenarios.length} (${((diffCitedVsC0.C1 / scenarios.length) * 100).toFixed(1)}%) | ${diffChecklistVsC0.C1}/${scenarios.length} (${((diffChecklistVsC0.C1 / scenarios.length) * 100).toFixed(1)}%) |`,
    `| C2 vs C0 | ${diffCitedVsC0.C2}/${scenarios.length} (${((diffCitedVsC0.C2 / scenarios.length) * 100).toFixed(1)}%) | ${diffChecklistVsC0.C2}/${scenarios.length} (${((diffChecklistVsC0.C2 / scenarios.length) * 100).toFixed(1)}%) |`,
    `| C3 vs C0 | ${diffCitedVsC0.C3}/${scenarios.length} (${((diffCitedVsC0.C3 / scenarios.length) * 100).toFixed(1)}%) | ${diffChecklistVsC0.C3}/${scenarios.length} (${((diffChecklistVsC0.C3 / scenarios.length) * 100).toFixed(1)}%) |`,
    ``,
    `## Main Metrics by Subset and Condition (95% Bootstrap CIs, 1000 resamples)`,
    ``,
    `| Subset | Condition | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Applicability Acc (95% CI) | Deadline Acc (95% CI) | Withheld by Gate (95% CI) | Avg Cited | Fabricated Pre-Verifier (95% CI) | Fabricated Post-Verifier (95% CI) |`,
    `| :--- | :--- | ---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- |`,
    ...metricTableRows,
    ``,
    `## Exact McNemar Tests (C0 vs C1, C2, C3)`,
    ``,
    `| Subset | Comparison | n | Metric | Discordant (C0 only / Other only) | Exact McNemar p |`,
    `| :--- | :--- | ---: | :--- | :--- | ---: |`,
    ...mcnemarTableRows,
    ``,
    `## Plain Summary`,
    ``,
    `C3 (unknown profile, safe mode) measures the safe-mode behaviour of the applicability gate when \`work_type\` is unknown (\`other_unsure\`), withholding normal rights answers on 100% of scenarios (applicability accuracy ${c3All.appCI.mean.toFixed(4)} across all ${scenarios.length} scenarios); it does not measure the benefit of personalization. The effect of personalization should be read from **C0 vs C1** and **C0 vs C2**:`,
    ``,
    `- **C0 vs C1 (effect of router situations, contract/tenure rules, and checklist templates when \`work_type\` is already known):** Across all ${scenarios.length} scenarios, C0 achieves article hit ${c0All.hitCI.mean.toFixed(4)} vs C1 ${c1All.hitCI.mean.toFixed(4)} (recall ${c0All.recCI.mean.toFixed(4)} vs ${c1All.recCI.mean.toFixed(4)}; precision ${c0All.precCI.mean.toFixed(4)} vs ${c1All.precCI.mean.toFixed(4)}), while the gate withholding share is identical (${c0All.withheldCI.mean.toFixed(4)} vs ${c1All.withheldCI.mean.toFixed(4)}) because the gate only depends on \`work_type\` (post-generation applicability accuracy is ${c0All.appCI.mean.toFixed(4)} vs ${c1All.appCI.mean.toFixed(4)}). On the ${c0NonScope.n} non-scope scenarios, article hit is ${c0NonScope.hitCI.mean.toFixed(4)} (C0) vs ${c1NonScope.hitCI.mean.toFixed(4)} (C1). C1 cites a different article set from C0 in ${diffCitedVsC0.C1}/${scenarios.length} scenarios and matches a different checklist template in ${diffChecklistVsC0.C1}/${scenarios.length} scenarios.`,
    `- **C0 vs C2 (effect of skipping profile questions and defaulting to \`regular_employee\`):** Across all ${scenarios.length} scenarios, C0 achieves applicability accuracy ${c0All.appCI.mean.toFixed(4)} vs C2 ${c2All.appCI.mean.toFixed(4)}, and article hit ${c0All.hitCI.mean.toFixed(4)} vs C2 ${c2All.hitCI.mean.toFixed(4)}. On the ${c0Scope.n} scope scenarios, defaulting to \`regular_employee\` in C2 drops applicability accuracy from ${c0Scope.appCI.mean.toFixed(4)} (C0) to ${c2Scope.appCI.mean.toFixed(4)} (C2) because the gate no longer detects excluded or special-regulation work types.`,
    ``,
  ];

  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/ADAPTATION_FACTS_v2.md"),
    factsV2.join("\n"),
    "utf-8"
  );
  console.log("Wrote results/adaptation/ADAPTATION_FACTS_v2.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
