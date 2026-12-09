import fs from "node:fs";
import path from "node:path";
import { TRANSLATION_MODEL } from "../src/lib/config.ts";
import { generateTextWithUsage } from "../src/lib/gemini.ts";
import { runPipeline, type PipelineResult } from "../src/lib/generate.ts";
import type { UserProfile } from "../src/lib/profile.ts";
import { translateAnswerWithGuard } from "../src/lib/translationGuard.ts";

interface Scenario {
  id: string;
  split: string;
  topic: string;
  role: UserProfile["role"];
  work_type: UserProfile["work_type"];
  contract_type: UserProfile["contract_type"];
  tenure: UserProfile["tenure"];
  situations: UserProfile["situations"];
  question: string;
  gold_articles: number[];
  applies: "yes" | "no" | "unclear";
}

const CHECK_DIR = path.resolve(process.cwd(), "data/eval/amharic_check");
const QUESTIONS_MD = path.join(CHECK_DIR, "amharic_questions.md");
const SELECTED_JSON = path.join(CHECK_DIR, "selected_scenarios.json");
const CONFIRMED_FILE = path.join(CHECK_DIR, "CONFIRMED");
const RESULTS_MD = path.join(CHECK_DIR, "results.md");

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function select12Scenarios(scenarios: Scenario[]): Scenario[] {
  const valid = scenarios.filter((s) => s.gold_articles.length > 0);
  const picked: Scenario[] = [];
  const usedIds = new Set<string>();

  const pickByTopic = (topic: string, count: number) => {
    for (const s of valid) {
      if (picked.filter((p) => p.topic === topic).length >= count) break;
      if (s.topic === topic && !usedIds.has(s.id)) {
        picked.push(s);
        usedIds.add(s.id);
      }
    }
  };

  // Required: 2 scope cases and 2 deadline cases
  pickByTopic("scope", 2);
  pickByTopic("deadlines", 2);

  // Cover remaining topics
  const otherTopics = [
    "dismissed",
    "unpaid_wages",
    "overtime",
    "leave",
    "resigning",
    "pregnancy_maternity",
    "injury",
  ];
  for (const t of otherTopics) {
    pickByTopic(t, 1);
  }
  // Add 1 more dismissed scenario to reach 12
  for (const s of valid) {
    if (picked.length >= 12) break;
    if (!usedIds.has(s.id)) {
      picked.push(s);
      usedIds.add(s.id);
    }
  }
  return picked.slice(0, 12);
}

async function translateEnToAmQuestion(question: string): Promise<string> {
  const prompt = `Translate this workplace/labour-law question from English into natural, clear Amharic (አማርኛ) as a worker or small employer in Ethiopia would ask it.
Keep all numbers, durations, and amounts in Arabic digits (0-9).
Return ONLY valid JSON: {"amharic": "..."}.

Question: ${JSON.stringify(question)}`;

  const res = await generateTextWithUsage(prompt, {
    model: TRANSLATION_MODEL,
    temperature: 0,
    systemInstruction: "Translate English question to Amharic JSON only.",
  });
  const parsed = JSON.parse(stripJsonFence(res.text)) as { amharic?: string };
  return (parsed.amharic ?? "").trim();
}

async function translateAmToEnQuestion(amharic: string): Promise<string> {
  const prompt = `Translate this workplace/labour-law question from Amharic into clear, accurate English.
Preserve all numbers, durations, amounts, and dates EXACTLY in Arabic digits (0-9).
Return ONLY valid JSON: {"english": "..."}.

Amharic: ${JSON.stringify(amharic)}`;

  const res = await generateTextWithUsage(prompt, {
    model: TRANSLATION_MODEL,
    temperature: 0,
    systemInstruction: "Translate Amharic question to English JSON only.",
  });
  const parsed = JSON.parse(stripJsonFence(res.text)) as { english?: string };
  return (parsed.english ?? "").trim();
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

async function runStepA(): Promise<void> {
  const scenarios = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/eval/scenarios.json"),
      "utf-8"
    )
  ) as Scenario[];

  const selected = select12Scenarios(scenarios);
  fs.mkdirSync(CHECK_DIR, { recursive: true });
  fs.writeFileSync(SELECTED_JSON, JSON.stringify(selected, null, 2), "utf-8");

  const md: string[] = [
    `# Amharic Round-Trip Check — Questions for Proofreading (Step 8a)`,
    ``,
    `- **Translation model:** \`${TRANSLATION_MODEL}\``,
    `- **Selected scenarios:** ${selected.length} (includes 2 scope and 2 deadlines cases across topics)`,
    `- **Next step:** Review the Amharic translations below, fill in \`Proofread (OK / fix):\`, and create \`data/eval/amharic_check/CONFIRMED\` before running Step 8b.`,
    ``,
  ];

  for (const s of selected) {
    console.log(`Translating ${s.id} (${s.topic}) to Amharic...`);
    const amQ = await translateEnToAmQuestion(s.question);
    md.push(`## ${s.id} (${s.topic}, ${s.role})`);
    md.push(`- **English:** ${s.question}`);
    md.push(`- **Amharic:** ${amQ}`);
    md.push(`- **Proofread (OK / fix):** `);
    md.push(``);
  }

  fs.writeFileSync(QUESTIONS_MD, md.join("\n"), "utf-8");
  console.log(`Wrote ${QUESTIONS_MD} (${selected.length} questions).`);
}

function parseReviewedQuestions(): Map<string, string> {
  const raw = fs.readFileSync(QUESTIONS_MD, "utf-8");
  const blocks = raw.split(/^## /m).slice(1);
  const map = new Map<string, string>();
  for (const b of blocks) {
    const idMatch = b.match(/^([^\s(]+)/);
    const amMatch = b.match(/- \*\*Amharic:\*\*\s*(.+)/);
    const fixMatch = b.match(/- \*\*Proofread \(OK \/ fix\):\*\*\s*(.+)/i);
    if (!idMatch || !amMatch) continue;
    const id = idMatch[1].trim();
    const fixRaw = fixMatch?.[1]?.trim() ?? "";
    if (fixRaw && !/^ok$/i.test(fixRaw)) {
      map.set(id, fixRaw.replace(/^fix:\s*/i, "").trim());
    } else {
      map.set(id, amMatch[1].trim());
    }
  }
  return map;
}

async function runStepBC(): Promise<void> {
  if (!fs.existsSync(CONFIRMED_FILE)) {
    console.error(
      `Blocked: ${CONFIRMED_FILE} does not exist. Complete proofreading of ${QUESTIONS_MD} and create CONFIRMED first.`
    );
    process.exit(1);
  }

  const selected = JSON.parse(
    fs.readFileSync(SELECTED_JSON, "utf-8")
  ) as Scenario[];
  const amQuestions = parseReviewedQuestions();

  let sameCitedCount = 0;
  let goldHitCount = 0;
  let appliesMatchCount = 0;
  let totalFields = 0;
  let passedFirst = 0;
  let passedRetry = 0;
  let fellBack = 0;

  const rows: string[] = [];

  for (const s of selected) {
    const amQ = amQuestions.get(s.id) ?? "";
    const rtEnQ = await translateAmToEnQuestion(amQ);

    const profile: UserProfile = {
      role: s.role,
      work_type: s.work_type,
      contract_type: s.contract_type,
      tenure: s.tenure,
      situations: s.situations,
    };

    const rtRes = await runPipeline("v3", profile, rtEnQ);
    const rtCited = citedArticlesFromResult(rtRes);

    const origRawPath = path.resolve(
      process.cwd(),
      `results/raw/v3/${s.id}.json`
    );
    const origRes = JSON.parse(
      fs.readFileSync(origRawPath, "utf-8")
    ) as PipelineResult;
    const origCited = citedArticlesFromResult(origRes);

    const sameCited =
      rtCited.length === origCited.length &&
      rtCited.every((v, i) => v === origCited[i]);
    if (sameCited) sameCitedCount++;

    const goldHit = s.gold_articles.some((g) => rtCited.includes(g));
    if (goldHit) goldHitCount++;

    const mappedApplies =
      rtRes.answer.applies === "yes"
        ? "yes"
        : rtRes.answer.applies === "no"
        ? "no"
        : "unclear";
    const appliesOk = mappedApplies === s.applies;
    if (appliesOk) appliesMatchCount++;

    const { stats } = await translateAnswerWithGuard(
      {
        summary: rtRes.answer.summary,
        key_points_claims: rtRes.answer.key_points.map((k) => k.claim),
        checklist_items: rtRes.answer.checklist.map((c) => c.item),
        deadlines_texts: rtRes.answer.deadlines.map((d) => d.text),
        who_to_approach: rtRes.answer.who_to_approach,
      },
      { bypassCache: false }
    );

    totalFields += stats.totalFields;
    passedFirst += stats.passedFirstTry;
    passedRetry += stats.passedAfterRetry;
    fellBack += stats.fellBackToEnglish;

    rows.push(
      `| ${s.id} | ${s.topic} | [${s.gold_articles.join(", ")}] | [${origCited.join(", ")}] | [${rtCited.join(", ")}] | ${sameCited ? "yes" : "no"} | ${goldHit ? "yes" : "no"} | ${appliesOk ? "yes" : "no"} | ${stats.passedFirstTry}/${stats.passedAfterRetry}/${stats.fellBackToEnglish} |`
    );
  }

  const out: string[] = [
    `# Amharic Round-Trip & Answer Translation Check Results`,
    ``,
    `> **Small sample notice:** \`n = ${selected.length}\` scenarios. Treat these counts as an exploratory check, not a large-scale benchmark.`,
    ``,
    `- **Translation model:** \`${TRANSLATION_MODEL}\``,
    `- **Exact cited-article match vs original V3:** ${sameCitedCount}/${selected.length}`,
    `- **Gold article hit (round-trip V3):** ${goldHitCount}/${selected.length}`,
    `- **Applicability accuracy (round-trip V3):** ${appliesMatchCount}/${selected.length}`,
    `- **Faithfulness guard field outcomes (first try / after retry / fell back to English):** ${passedFirst} / ${passedRetry} / ${fellBack} (total fields: ${totalFields})`,
    ``,
    `| ID | Topic | Gold | Orig V3 Cited | Round-Trip V3 Cited | Same Cited | Gold Hit | Applies Match | Guard (1st/Retry/Fallback) |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
    ...rows,
    ``,
  ];

  fs.writeFileSync(RESULTS_MD, out.join("\n"), "utf-8");
  console.log(`Wrote ${RESULTS_MD}.`);
}

async function main(): Promise<void> {
  const mode = process.argv.includes("--run-check") ? "bc" : "a";
  if (mode === "bc") {
    await runStepBC();
  } else {
    await runStepA();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
