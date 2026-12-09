import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";
import { GENERATION_MODEL } from "../src/lib/config.ts";
import { generateText } from "../src/lib/gemini.ts";

const CSV_PATH = path.resolve(process.cwd(), "data/eval/scenarios_template.csv");
const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const RULES_APP_PATH = path.resolve(process.cwd(), "data/rules/applicability.json");
const RAW_DIR = path.resolve(process.cwd(), "data/eval/label_check");
const OUT_CHECK_JSON = path.resolve(process.cwd(), "data/eval/label_check.json");
const OUT_QUEUE_MD = path.resolve(process.cwd(), "data/eval/human_review_queue.md");

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseJsonObj(raw: string): Record<string, unknown> {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return {};
  try {
    return JSON.parse(m[0]) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function main(): Promise<void> {
  fs.mkdirSync(RAW_DIR, { recursive: true });

  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];
  const byNum = new Map(articles.map((a) => [a.article_number, a]));
  const tocText = articles
    .map(
      (a) =>
        `Article ${a.article_number}: ${a.title} (${[a.part, a.chapter].filter(Boolean).join(", ")})`
    )
    .join("\n");

  const rawLines = fs
    .readFileSync(CSV_PATH, "utf-8")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  const headers = parseCsvLine(rawLines[0]);
  const rows = rawLines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? "";
    });
    return obj;
  });

  const results: {
    id: string;
    split: string;
    topic: string;
    draft_articles: number[];
    draft_applies: string;
    promptA_articles: number[];
    promptB_articles: number[];
    consensus_articles: number[];
    consensus_applies: string;
    consensus_deadline_article: number | null;
    comparison: "match" | "partial" | "conflict";
    label_status: "ai_checked" | "needs_review";
  }[] = [];

  for (let idx = 0; idx < rows.length; idx++) {
    const r = rows[idx];
    const id = r.id;
    const scenarioDesc = `Role: ${r.role}\nWork type: ${r.work_type}\nContract: ${r.contract_type}\nTenure: ${r.tenure}\nSituations: ${r.situations}\nQuestion: ${r.question}`;

    // Stage 1: propose up to 8 candidate articles from TOC
    const stage1Prompt = `You are indexing Ethiopia's Labour Proclamation No. 1156/2019.
Given ONLY the Table of Contents below and the user's scenario, list up to 8 candidate article numbers that could answer the question (always include 2 and 3 if coverage/scope is involved).
Return ONLY JSON: {"candidates": [1, 2, ...]}.

Table of Contents:
${tocText}

Scenario:
${scenarioDesc}`;

    const s1Raw = await generateText(stage1Prompt, {
      model: GENERATION_MODEL,
      temperature: 0,
    });
    const s1Obj = parseJsonObj(s1Raw);
    const candRaw = Array.isArray(s1Obj.candidates) ? s1Obj.candidates : [];
    const candSet = new Set<number>(
      candRaw
        .map(Number)
        .filter((n) => Number.isInteger(n) && byNum.has(n))
        .slice(0, 8)
    );
    // Always include Art 2 and 3 for applicability grounding
    candSet.add(2);
    candSet.add(3);

    const candText = Array.from(candSet)
      .sort((a, b) => a - b)
      .map((n) => {
        const a = byNum.get(n)!;
        return `Article ${a.article_number}: ${a.title}\n${a.text}`;
      })
      .join("\n\n---\n\n");

    // Stage 2A
    const promptA = `Read ONLY the Ethiopian Labour Proclamation No. 1156/2019 articles provided below.
For the user scenario, pick the 1 to 3 articles that a good answer MUST cite, state whether the Proclamation applies ("yes", "no", or "unclear"), and identify the single deadline article if any (or null).
Return ONLY JSON: {"articles": [n1, ...], "applies": "yes"|"no"|"unclear", "deadline_article": number|null}.

Articles:
${candText}

Scenario:
${scenarioDesc}`;

    // Stage 2B (differently worded)
    const promptB = `You are a strict legal citation reviewer for Ethiopia's Labour Proclamation No. 1156/2019.
Using ONLY the statutory text below, determine:
1) applies: "yes" if covered, "no" if excluded under Article 3(2), or "unclear" if dependent on a Council of Ministers regulation or further facts.
2) articles: 1 to 3 essential article numbers that directly govern this scenario.
3) deadline_article: the article number specifying a time limit/limitation period if relevant, otherwise null.
Return ONLY JSON: {"articles": [n1, ...], "applies": "yes"|"no"|"unclear", "deadline_article": number|null}.

Statutory Text:
${candText}

User Case:
${scenarioDesc}`;

    const rawA = await generateText(promptA, {
      model: GENERATION_MODEL,
      temperature: 0,
    });
    const rawB = await generateText(promptB, {
      model: GENERATION_MODEL,
      temperature: 0,
    });

    const parsedA = parseJsonObj(rawA);
    const parsedB = parseJsonObj(rawB);

    fs.writeFileSync(
      path.join(RAW_DIR, `${id}_promptA.json`),
      JSON.stringify({ raw: rawA, parsed: parsedA }, null, 2) + "\n",
      "utf-8"
    );
    fs.writeFileSync(
      path.join(RAW_DIR, `${id}_promptB.json`),
      JSON.stringify({ raw: rawB, parsed: parsedB }, null, 2) + "\n",
      "utf-8"
    );

    const artsA = (Array.isArray(parsedA.articles) ? parsedA.articles : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && byNum.has(n));
    const artsB = (Array.isArray(parsedB.articles) ? parsedB.articles : [])
      .map(Number)
      .filter((n) => Number.isInteger(n) && byNum.has(n));

    const consensusArts = Array.from(
      new Set(artsA.filter((n) => artsB.includes(n)))
    ).sort((a, b) => a - b);

    const appA = String(parsedA.applies ?? "unclear").toLowerCase();
    const appB = String(parsedB.applies ?? "unclear").toLowerCase();
    const consensusApplies = appA === appB ? appA : "unclear";

    const dlA = typeof parsedA.deadline_article === "number" ? parsedA.deadline_article : null;
    const dlB = typeof parsedB.deadline_article === "number" ? parsedB.deadline_article : null;
    const consensusDl = dlA !== null && dlA === dlB ? dlA : null;

    const draftArts = r.gold_articles
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number)
      .sort((a, b) => a - b);

    const draftSet = new Set(draftArts);
    const consSet = new Set(consensusArts);
    const overlap = consensusArts.filter((n) => draftSet.has(n));
    const sameArtSet =
      draftSet.size === consSet.size &&
      draftArts.every((n) => consSet.has(n));

    let comparison: "match" | "partial" | "conflict";
    if (sameArtSet && consensusApplies === r.applies) {
      comparison = "match";
    } else if (overlap.length > 0) {
      comparison = "partial";
    } else {
      comparison = "conflict";
    }

    const labelStatus =
      comparison === "match" ? "ai_checked" : "needs_review";
    r.label_status = labelStatus;

    results.push({
      id,
      split: r.split,
      topic: r.topic,
      draft_articles: draftArts,
      draft_applies: r.applies,
      promptA_articles: artsA,
      promptB_articles: artsB,
      consensus_articles: consensusArts,
      consensus_applies: consensusApplies,
      consensus_deadline_article: consensusDl,
      comparison,
      label_status: labelStatus,
    });

    if ((idx + 1) % 10 === 0 || idx + 1 === rows.length) {
      console.log(`Label check progress: ${idx + 1}/${rows.length}`);
    }
  }

  // Write updated CSV (keeping drafted gold_articles untouched!)
  const outCsv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h] ?? "")).join(",")),
  ];
  fs.writeFileSync(CSV_PATH, outCsv.join("\n") + "\n", "utf-8");

  const counts = {
    match: results.filter((r) => r.comparison === "match").length,
    partial: results.filter((r) => r.comparison === "partial").length,
    conflict: results.filter((r) => r.comparison === "conflict").length,
  };
  fs.writeFileSync(
    OUT_CHECK_JSON,
    JSON.stringify(
      {
        method: "two-stage (TOC candidate selection + dual-prompt full-text consensus)",
        model: GENERATION_MODEL,
        counts,
        results,
      },
      null,
      2
    ) + "\n",
    "utf-8"
  );

  // Build data/eval/human_review_queue.md (cap around 30 items; prioritize heldout, conflicts, partials)
  const MAX_QUEUE_ITEMS = 30;
  const needsReview = results.filter((r) => r.label_status === "needs_review");
  needsReview.sort((a, b) => {
    const aHeld = a.split === "heldout" ? 0 : 1;
    const bHeld = b.split === "heldout" ? 0 : 1;
    if (aHeld !== bHeld) return aHeld - bHeld;
    const aConf = a.comparison === "conflict" ? 0 : 1;
    const bConf = b.comparison === "conflict" ? 0 : 1;
    if (aConf !== bConf) return aConf - bConf;
    return a.id.localeCompare(b.id);
  });

  const aiChecked = results.filter((r) => r.label_status === "ai_checked");
  const heldoutChecked = seededShuffle(
    aiChecked.filter((r) => r.split === "heldout"),
    42
  );
  const devChecked = seededShuffle(
    aiChecked.filter((r) => r.split === "dev"),
    42
  );
  const sampledChecked = [...heldoutChecked, ...devChecked].slice(0, 8);

  const appRules = JSON.parse(
    fs.readFileSync(RULES_APP_PATH, "utf-8")
  ) as { id: string; outcome: string; article_refs: string[]; plain_explanation: string; source_quote: string }[];

  // Allocate up to 30 items: needsReview first, then appRules (8), then sampledChecked (8)
  const selectedNeeds = needsReview.slice(0, MAX_QUEUE_ITEMS);
  const remaining = Math.max(0, MAX_QUEUE_ITEMS - selectedNeeds.length);
  const selectedAppRules = appRules.slice(0, Math.min(8, remaining));
  const remaining2 = Math.max(0, remaining - selectedAppRules.length);
  const selectedSampled = sampledChecked.slice(0, remaining2);

  const rowById = new Map(rows.map((r) => [r.id, r]));
  const qLines: string[] = [
    "# Human Review Queue",
    "",
    `Total items in queue: ${selectedNeeds.length + selectedSampled.length + selectedAppRules.length} (needs_review: ${selectedNeeds.length}/${needsReview.length}, sampled ai_checked: ${selectedSampled.length}, applicability rules: ${selectedAppRules.length})`,
    "",
    "## Scenarios (Draft vs Independent Model Consensus)",
    "",
  ];

  for (const item of [...selectedNeeds, ...selectedSampled]) {
    const row = rowById.get(item.id)!;
    const unionArts = Array.from(
      new Set([...item.draft_articles, ...item.consensus_articles])
    ).sort((a, b) => a - b);

    qLines.push(
      `### [SCENARIO] ${item.id} | split: ${item.split} | topic: ${item.topic} | status: ${item.label_status} (${item.comparison})`
    );
    qLines.push(`- **Question:** ${row.question}`);
    qLines.push(
      `- **Drafted labels:** articles=[${item.draft_articles.join(", ")}], applies=${item.draft_applies}`
    );
    qLines.push(
      `- **Model consensus:** articles=[${item.consensus_articles.join(", ")}], applies=${item.consensus_applies}`
    );
    qLines.push("");
    for (const artNum of unionArts) {
      const a = byNum.get(artNum);
      if (!a) continue;
      qLines.push(`**Article ${a.article_number}: ${a.title}**`);
      qLines.push("```text");
      qLines.push(a.text);
      qLines.push("```");
    }
    qLines.push("Verdict: OK / CHANGE");
    qLines.push("If CHANGE, correct value:");
    qLines.push("");
  }

  qLines.push("## Applicability Rules");
  qLines.push("");
  for (const rule of selectedAppRules) {
    qLines.push(`### [RULE] ${rule.id} (${rule.article_refs.join(", ")})`);
    qLines.push(`- **Outcome:** ${rule.outcome}`);
    qLines.push(`- **Explanation:** ${rule.plain_explanation}`);
    qLines.push("```text");
    qLines.push(rule.source_quote);
    qLines.push("```");
    qLines.push("Verdict: OK / CHANGE");
    qLines.push("If CHANGE, correct value:");
    qLines.push("");
  }

  fs.writeFileSync(OUT_QUEUE_MD, qLines.join("\n"), "utf-8");
  console.log("Label check counts:", counts);
  console.log(
    `Wrote ${OUT_CHECK_JSON} and ${OUT_QUEUE_MD} (${selectedNeeds.length + selectedSampled.length + selectedAppRules.length} items)`
  );
}

main().catch((err: unknown) => {
  console.error("Label check failed:", err);
  process.exit(1);
});
