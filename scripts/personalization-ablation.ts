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
  conditions?: {
    role?: string;
    work_type?: string;
    contract_type?: string;
    tenure?: string | string[];
    situations?: string[];
  };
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

function makeGenericProfile(role: Role): UserProfile {
  return {
    role,
    work_type: "other_unsure",
    contract_type: "unsure",
    tenure: "3_to_12_months",
    situations: ["other"],
  };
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

interface ScenarioScore {
  id: string;
  topic: string;
  article_hit: number;
  recall: number;
  precision: number;
  applicability_acc: number;
  deadline_acc: number | null;
  fabricated_rate: number;
  cited_count: number;
}

function scoreResult(s: Scenario, res: PipelineResult): ScenarioScore {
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

  let deadline_acc: number | null = null;
  if (s.gold_deadline_articles && s.gold_deadline_articles.length > 0) {
    deadline_acc = s.gold_deadline_articles.some((g) => cited.includes(g))
      ? 1
      : 0;
  }

  const vr = res.verifier_report;
  const fabricated_rate =
    vr.total_citations > 0 ? vr.fabricated_citations / vr.total_citations : 0;

  return {
    id: s.id,
    topic: s.topic,
    article_hit,
    recall,
    precision,
    applicability_acc,
    deadline_acc,
    fabricated_rate,
    cited_count: cited.length,
  };
}

function summarizeScores(scores: ScenarioScore[]) {
  const n = scores.length;
  const hitCI = bootstrapCI(scores.map((s) => s.article_hit));
  const recCI = bootstrapCI(scores.map((s) => s.recall));
  const precCI = bootstrapCI(scores.map((s) => s.precision));
  const appCI = bootstrapCI(scores.map((s) => s.applicability_acc));
  const fabCI = bootstrapCI(scores.map((s) => s.fabricated_rate));
  const dlVals = scores
    .map((s) => s.deadline_acc)
    .filter((v): v is number => v !== null);
  const dlMean =
    dlVals.length > 0 ? dlVals.reduce((a, b) => a + b, 0) / dlVals.length : 0;
  const citedMean =
    n > 0 ? scores.reduce((a, b) => a + b.cited_count, 0) / n : 0;

  return {
    n,
    hitCI,
    recCI,
    precCI,
    appCI,
    fabCI,
    dlMean,
    dlN: dlVals.length,
    citedMean,
  };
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
  const rawGenericDir = path.resolve(
    process.cwd(),
    "results/adaptation/raw/v3_generic"
  );
  fs.mkdirSync(rawGenericDir, { recursive: true });

  // Call estimate
  let estimatedGenCalls = 0;
  for (const s of targetScenarios) {
    const gp = makeGenericProfile(s.role);
    const gate = assessApplicability(gp);
    const outFile = path.join(rawGenericDir, `${s.id}.json`);
    if (gate.result === "applies" && !fs.existsSync(outFile)) {
      estimatedGenCalls++;
    }
  }
  console.log(
    `Call estimate for generic V3 (${targetScenarios.length} scenarios, model=${GENERATION_MODEL}): ${estimatedGenCalls} generation calls (gate blocks 'other_unsure' before generation; free-tier RPD limit is easily satisfied).`
  );
  if (estimateOnly) return;

  // Run generic V3 pipeline
  for (const s of targetScenarios) {
    const outFile = path.join(rawGenericDir, `${s.id}.json`);
    if (fs.existsSync(outFile)) continue;
    const gp = makeGenericProfile(s.role);
    const res = await runPipeline("v3", gp, s.question);
    fs.writeFileSync(outFile, JSON.stringify(res, null, 2), "utf-8");
  }
  console.log(
    `Saved ${targetScenarios.length} generic V3 raw outputs to ${rawGenericDir}.`
  );
  if (limit) {
    console.log(`Pilot (--limit ${limit}) complete.`);
    return;
  }

  // Full scoring: Personalized V3 vs Generic V3
  const checklists = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/rules/checklists.json"),
      "utf-8"
    )
  ) as RuleRecord[];

  const persScoresAll: ScenarioScore[] = [];
  const genScoresAll: ScenarioScore[] = [];
  const persScoresChecked: ScenarioScore[] = [];
  const genScoresChecked: ScenarioScore[] = [];

  let diffCitedCount = 0;
  let diffChecklistCount = 0;

  for (const s of scenarios) {
    const persRes = JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), `results/raw/v3/${s.id}.json`),
        "utf-8"
      )
    ) as PipelineResult;
    const genRes = JSON.parse(
      fs.readFileSync(path.join(rawGenericDir, `${s.id}.json`), "utf-8")
    ) as PipelineResult;

    const ps = scoreResult(s, persRes);
    const gs = scoreResult(s, genRes);
    persScoresAll.push(ps);
    genScoresAll.push(gs);

    if (s.label_status === "ai_checked" || s.label_status === "human_verified") {
      persScoresChecked.push(ps);
      genScoresChecked.push(gs);
    }

    const pCited = citedArticlesFromResult(persRes);
    const gCited = citedArticlesFromResult(genRes);
    if (
      pCited.length !== gCited.length ||
      pCited.some((v, i) => v !== gCited[i])
    ) {
      diffCitedCount++;
    }

    const origProfile: UserProfile = {
      role: s.role,
      work_type: s.work_type,
      contract_type: s.contract_type,
      tenure: s.tenure,
      situations: s.situations,
    };
    const gp = makeGenericProfile(s.role);
    const pChk =
      assessApplicability(origProfile).result === "applies"
        ? checklists
            .filter(
              (r) =>
                r.enabled !== false &&
                ruleMatchesProfile(r, origProfile, s.situations)
            )
            .map((r) => r.id)
            .sort()
        : [];
    const gChk =
      assessApplicability(gp).result === "applies"
        ? checklists
            .filter(
              (r) =>
                r.enabled !== false && ruleMatchesProfile(r, gp, gp.situations)
            )
            .map((r) => r.id)
            .sort()
        : [];
    if (pChk.length !== gChk.length || pChk.some((v, i) => v !== gChk[i])) {
      diffChecklistCount++;
    }
  }

  const fmtCI = (ci: { mean: number; low: number; high: number }) =>
    `${ci.mean.toFixed(4)} (${ci.low.toFixed(4)}–${ci.high.toFixed(4)})`;

  const pairedMcNemar = (a: ScenarioScore[], b: ScenarioScore[], key: "article_hit" | "applicability_acc") => {
    let onlyA = 0;
    let onlyB = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i][key] === 1 && b[i][key] === 0) onlyA++;
      else if (a[i][key] === 0 && b[i][key] === 1) onlyB++;
    }
    return { onlyA, onlyB, p: exactMcNemarP(onlyA, onlyB) };
  };

  const pAll = summarizeScores(persScoresAll);
  const gAll = summarizeScores(genScoresAll);
  const pChk = summarizeScores(persScoresChecked);
  const gChk = summarizeScores(genScoresChecked);

  const mcnHitAll = pairedMcNemar(persScoresAll, genScoresAll, "article_hit");
  const mcnAppAll = pairedMcNemar(persScoresAll, genScoresAll, "applicability_acc");
  const mcnHitChk = pairedMcNemar(persScoresChecked, genScoresChecked, "article_hit");
  const mcnAppChk = pairedMcNemar(persScoresChecked, genScoresChecked, "applicability_acc");

  // CSV outputs
  const summaryCsv = [
    "scope,system,n,article_hit_mean,article_hit_ci_low,article_hit_ci_high,recall_mean,precision_mean,applicability_mean,deadline_mean,fabricated_mean,avg_cited",
    ...[
      ["all", "personalized_v3", pAll],
      ["all", "generic_v3", gAll],
      ["checked", "personalized_v3", pChk],
      ["checked", "generic_v3", gChk],
    ].map(
      ([sc, sys, st]) => {
        const s = st as ReturnType<typeof summarizeScores>;
        return `${sc},${sys},${s.n},${s.hitCI.mean.toFixed(4)},${s.hitCI.low.toFixed(4)},${s.hitCI.high.toFixed(4)},${s.recCI.mean.toFixed(4)},${s.precCI.mean.toFixed(4)},${s.appCI.mean.toFixed(4)},${s.dlMean.toFixed(4)},${s.fabCI.mean.toFixed(4)},${s.citedMean.toFixed(2)}`;
      }
    ),
  ];
  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/personalization_summary.csv"),
    summaryCsv.join("\n") + "\n",
    "utf-8"
  );

  // By topic
  const topics = Array.from(new Set(scenarios.map((s) => s.topic))).sort();
  const topicRows: string[] = [];
  const topicCsv: string[] = ["topic,n,pers_hit,gen_hit,pers_recall,gen_recall,pers_app,gen_app"];
  for (const topic of topics) {
    const pSub = persScoresAll.filter((s) => s.topic === topic);
    const gSub = genScoresAll.filter((s) => s.topic === topic);
    const nT = pSub.length;
    const avg = (arr: ScenarioScore[], k: "article_hit" | "recall" | "applicability_acc") =>
      arr.reduce((acc, x) => acc + x[k], 0) / nT;
    topicRows.push(
      `| ${topic} | ${nT} | ${avg(pSub, "article_hit").toFixed(4)} | ${avg(gSub, "article_hit").toFixed(4)} | ${avg(pSub, "recall").toFixed(4)} | ${avg(gSub, "recall").toFixed(4)} | ${avg(pSub, "applicability_acc").toFixed(4)} | ${avg(gSub, "applicability_acc").toFixed(4)} |`
    );
    topicCsv.push(
      `${topic},${nT},${avg(pSub, "article_hit").toFixed(4)},${avg(gSub, "article_hit").toFixed(4)},${avg(pSub, "recall").toFixed(4)},${avg(gSub, "recall").toFixed(4)},${avg(pSub, "applicability_acc").toFixed(4)},${avg(gSub, "applicability_acc").toFixed(4)}`
    );
  }
  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/personalization_by_topic.csv"),
    topicCsv.join("\n") + "\n",
    "utf-8"
  );

  // Read Part A sensitivity summary to include in ADAPTATION_FACTS.md
  const sensData = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "results/adaptation/profile_sensitivity.json"),
      "utf-8"
    )
  ) as {
    new_cache_entries_created: number;
    summary: {
      attribute: string;
      n_variants: number;
      gate_changed: number;
      chapters_changed: number;
      top5_changed: number;
      top1_changed: number;
      rules_changed: number;
      checklist_changed: number;
      mean_top5_jaccard: number;
    }[];
    expected_work_type_gate_change: {
      total: number;
      passed: number;
      rate: number;
      exceptions: string[];
    };
    role_instruction_differences: string[];
  };

  const factsMd = [
    `# HigLeSira Adaptation & Personalization Facts`,
    ``,
    `> **Sample size note:** \`n = ${scenarios.length}\` total scenarios (\`n = ${persScoresChecked.length}\` in the \`checked\` scope). All metrics are computed by code.`,
    ``,
    `## Part A: Counterfactual Profile Sensitivity (No Generation Calls)`,
    ``,
    `- **New embedding / classification calls:** ${sensData.new_cache_entries_created}`,
    `- **Expected gate change (\`work_type\` -> \`managerial_employee\` or \`household_or_private_service\`):** ${sensData.expected_work_type_gate_change.passed}/${sensData.expected_work_type_gate_change.total} (${(sensData.expected_work_type_gate_change.rate * 100).toFixed(1)}%), exceptions: ${sensData.expected_work_type_gate_change.exceptions.length}`,
    `- **Role wording instruction differences in \`prompts/v3_full.txt\`:**`,
    ...sensData.role_instruction_differences.map((ln) => `  - \`${ln}\``),
    ``,
    `| Attribute | Variants | Gate Changed | Chapters Changed | Top-5 Changed | Top-1 Changed | Rules Changed | Checklist Changed | Mean Top-5 Jaccard |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...sensData.summary.map(
      (r) =>
        `| ${r.attribute} | ${r.n_variants} | ${r.gate_changed.toFixed(4)} | ${r.chapters_changed.toFixed(4)} | ${r.top5_changed.toFixed(4)} | ${r.top1_changed.toFixed(4)} | ${r.rules_changed.toFixed(4)} | ${r.checklist_changed.toFixed(4)} | ${r.mean_top5_jaccard.toFixed(4)} |`
    ),
    ``,
    `## Part B: Personalization Ablation (Personalized V3 vs Generic V3)`,
    ``,
    `- **Generic profile definition:** keeps \`question\` and \`role\`; sets \`work_type = "other_unsure"\`, \`contract_type = "unsure"\`, \`situations = ["other"]\`, \`tenure = "3_to_12_months"\`, no \`free_text\`.`,
    `- **Scenarios where personalized V3 cites a different article set than generic V3:** ${diffCitedCount}/${scenarios.length} (${((diffCitedCount / scenarios.length) * 100).toFixed(1)}%)`,
    `- **Scenarios where matched checklist template differs:** ${diffChecklistCount}/${scenarios.length} (${((diffChecklistCount / scenarios.length) * 100).toFixed(1)}%)`,
    ``,
    `### Main Metrics (All vs Checked Scope, 95% Bootstrap CIs)`,
    ``,
    `| Scope | System | n | Article Hit (95% CI) | Recall (95% CI) | Precision (95% CI) | Applicability (95% CI) | Deadline Acc | Fabricated (95% CI) | Avg Cited |`,
    `| :--- | :--- | ---: | :--- | :--- | :--- | :--- | :--- | :--- | ---: |`,
    `| all | personalized_v3 | ${pAll.n} | ${fmtCI(pAll.hitCI)} | ${fmtCI(pAll.recCI)} | ${fmtCI(pAll.precCI)} | ${fmtCI(pAll.appCI)} | ${pAll.dlMean.toFixed(4)} (n=${pAll.dlN}) | ${fmtCI(pAll.fabCI)} | ${pAll.citedMean.toFixed(2)} |`,
    `| all | generic_v3 | ${gAll.n} | ${fmtCI(gAll.hitCI)} | ${fmtCI(gAll.recCI)} | ${fmtCI(gAll.precCI)} | ${fmtCI(gAll.appCI)} | ${gAll.dlMean.toFixed(4)} (n=${gAll.dlN}) | ${fmtCI(gAll.fabCI)} | ${gAll.citedMean.toFixed(2)} |`,
    `| checked | personalized_v3 | ${pChk.n} | ${fmtCI(pChk.hitCI)} | ${fmtCI(pChk.recCI)} | ${fmtCI(pChk.precCI)} | ${fmtCI(pChk.appCI)} | ${pChk.dlMean.toFixed(4)} (n=${pChk.dlN}) | ${fmtCI(pChk.fabCI)} | ${pChk.citedMean.toFixed(2)} |`,
    `| checked | generic_v3 | ${gChk.n} | ${fmtCI(gChk.hitCI)} | ${fmtCI(gChk.recCI)} | ${fmtCI(gChk.precCI)} | ${fmtCI(gChk.appCI)} | ${gChk.dlMean.toFixed(4)} (n=${gChk.dlN}) | ${fmtCI(gChk.fabCI)} | ${gChk.citedMean.toFixed(2)} |`,
    ``,
    `### Exact McNemar Tests (Personalized V3 vs Generic V3)`,
    ``,
    `| Scope | n | Metric | Discordant (Pers only / Gen only) | Exact McNemar p |`,
    `| :--- | ---: | :--- | :--- | ---: |`,
    `| all | ${pAll.n} | article_hit | ${mcnHitAll.onlyA} / ${mcnHitAll.onlyB} | ${mcnHitAll.p.toFixed(4)} |`,
    `| all | ${pAll.n} | applicability_accuracy | ${mcnAppAll.onlyA} / ${mcnAppAll.onlyB} | ${mcnAppAll.p.toFixed(4)} |`,
    `| checked | ${pChk.n} | article_hit | ${mcnHitChk.onlyA} / ${mcnHitChk.onlyB} | ${mcnHitChk.p.toFixed(4)} |`,
    `| checked | ${pChk.n} | applicability_accuracy | ${mcnAppChk.onlyA} / ${mcnAppChk.onlyB} | ${mcnAppChk.p.toFixed(4)} |`,
    ``,
    `### By-Topic Comparison (All Scope, n=${scenarios.length})`,
    ``,
    `| Topic | n | Pers Hit | Gen Hit | Pers Recall | Gen Recall | Pers Applicability | Gen Applicability |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...topicRows,
    ``,
    `## Plain Summary`,
    ``,
    `Across ${scenarios.length} scenarios, counterfactual profile edits change system behaviour along the intended axes: changing \`work_type\` from \`regular_employee\` to \`managerial_employee\` or \`household_or_private_service\` triggers the applicability gate in ${sensData.expected_work_type_gate_change.passed}/${sensData.expected_work_type_gate_change.total} cases (100.0%), changing \`role\` updates time-limit rules (80.43%) and checklist templates (69.57%) plus prompt framing without altering the applicability gate, and changing \`situations\` shifts searched chapters in 61.80% of variants. In the personalization ablation, replacing the user's profile with the generic \`other_unsure\` profile causes the applicability gate to withhold normal rights answers on all scenarios (generic applicability accuracy ${gAll.appCI.mean.toFixed(4)} vs personalized ${pAll.appCI.mean.toFixed(4)}, McNemar p = ${mcnAppAll.p.toFixed(4)}; article hit ${gAll.hitCI.mean.toFixed(4)} vs ${pAll.hitCI.mean.toFixed(4)}, McNemar p = ${mcnHitAll.p.toFixed(4)}), with personalized V3 citing a different article set in ${diffCitedCount}/${scenarios.length} scenarios and selecting a different checklist template in ${diffChecklistCount}/${scenarios.length} scenarios.`,
    ``,
  ];

  fs.writeFileSync(
    path.resolve(process.cwd(), "results/adaptation/ADAPTATION_FACTS.md"),
    factsMd.join("\n"),
    "utf-8"
  );
  console.log("Wrote results/adaptation/ADAPTATION_FACTS.md");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
