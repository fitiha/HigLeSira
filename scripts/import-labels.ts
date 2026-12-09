import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";

const QUEUE_PATH = path.resolve(
  process.cwd(),
  "data/eval/human_review_queue.md"
);
const VERIFICATION_PATH = path.resolve(
  process.cwd(),
  "data/eval/label_verification.md"
);
const CSV_PATH = path.resolve(process.cwd(), "data/eval/scenarios_template.csv");
const ARTICLES_PATH = path.resolve(
  process.cwd(),
  "data/processed/articles.json"
);
const RULES_DIR = path.resolve(process.cwd(), "data/rules");

interface QueueEntry {
  kind: "scenario" | "rule";
  id: string;
  verdictRaw: string;
  correctRaw: string;
}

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

function parseReviewQueue(content: string): QueueEntry[] {
  const entries: QueueEntry[] = [];
  let current: QueueEntry | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    const mScn = line.match(/^###\s+\[SCENARIO\]\s+([^\s|]+)/);
    const mRule = line.match(/^###\s+\[RULE\]\s+([^\s(]+)/);
    const mLegacy = !mScn && !mRule ? line.match(/^##\s+([^\s|]+)/) : null;

    if (mScn || mRule || mLegacy) {
      if (current) entries.push(current);
      current = {
        kind: mRule ? "rule" : "scenario",
        id: (mScn?.[1] ?? mRule?.[1] ?? mLegacy?.[1] ?? "").trim(),
        verdictRaw: "",
        correctRaw: "",
      };
      continue;
    }
    if (!current) continue;

    if (line.startsWith("Verdict:")) {
      current.verdictRaw = line.slice("Verdict:".length).trim();
    } else if (line.startsWith("If CHANGE, correct value:")) {
      current.correctRaw = line
        .slice("If CHANGE, correct value:".length)
        .trim();
    } else if (line.startsWith("If CHANGE, correct gold articles:")) {
      current.correctRaw = line
        .slice("If CHANGE, correct gold articles:".length)
        .trim();
    }
  }
  if (current) entries.push(current);
  return entries;
}

function parseArticleList(
  raw: string,
  validArticles: Set<number>,
  id: string
): { nums: number[]; error: string | null } {
  const tokens = raw.split(/[;,|\s]+/).filter(Boolean);
  const nums: number[] = [];
  for (const tok of tokens) {
    if (!/^\d+$/.test(tok)) {
      return { nums: [], error: `${id}: malformed article token '${tok}'` };
    }
    const n = Number(tok);
    if (!validArticles.has(n)) {
      return { nums: [], error: `${id}: non-existent Article ${n}` };
    }
    if (!nums.includes(n)) nums.push(n);
  }
  return { nums, error: null };
}

function main(): void {
  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];
  const validArticles = new Set(articles.map((a) => a.article_number));

  const targetFile = fs.existsSync(QUEUE_PATH)
    ? QUEUE_PATH
    : VERIFICATION_PATH;
  const entries = parseReviewQueue(fs.readFileSync(targetFile, "utf-8"));

  const rawCsvLines = fs
    .readFileSync(CSV_PATH, "utf-8")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  const headers = parseCsvLine(rawCsvLines[0]);
  const rows = rawCsvLines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? "";
    });
    return obj;
  });
  const rowById = new Map(rows.map((r) => [r.id, r]));

  const ruleFiles = ["applicability.json", "time_limits.json", "checklists.json"];
  const rulesByFile = new Map<string, Record<string, unknown>[]>();
  const ruleIndex = new Map<string, Record<string, unknown>>();
  for (const rf of ruleFiles) {
    const arr = JSON.parse(
      fs.readFileSync(path.join(RULES_DIR, rf), "utf-8")
    ) as Record<string, unknown>[];
    rulesByFile.set(rf, arr);
    for (const r of arr) {
      ruleIndex.set(String(r.id), r);
    }
  }

  const errors: string[] = [];
  let scnVerified = 0;
  let ruleVerified = 0;

  for (const entry of entries) {
    const vUpper = entry.verdictRaw.toUpperCase();
    if (!vUpper || vUpper === "OK / CHANGE") continue;
    if (vUpper !== "OK" && vUpper !== "CHANGE") {
      errors.push(`${entry.id}: invalid Verdict '${entry.verdictRaw}'`);
      continue;
    }

    if (entry.kind === "scenario") {
      const row = rowById.get(entry.id);
      if (!row) {
        errors.push(`${entry.id}: scenario not found in scenarios_template.csv`);
        continue;
      }
      if (vUpper === "CHANGE") {
        const parsed = parseArticleList(entry.correctRaw, validArticles, entry.id);
        if (parsed.error) {
          errors.push(parsed.error);
          continue;
        }
        if (parsed.nums.length === 0) {
          errors.push(`${entry.id}: Verdict CHANGE requires corrected articles`);
          continue;
        }
        row.gold_articles = parsed.nums.join(";");
      }
      row.label_status = "human_verified";
      scnVerified += 1;
    } else {
      const rule = ruleIndex.get(entry.id);
      if (!rule) {
        errors.push(`${entry.id}: rule not found in data/rules/*.json`);
        continue;
      }
      if (vUpper === "CHANGE" && entry.correctRaw) {
        rule.outcome = entry.correctRaw;
      }
      rule.verified_level = "human_verified";
      ruleVerified += 1;
    }
  }

  if (errors.length > 0) {
    console.error("Import errors:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const outCsv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h] ?? "")).join(",")),
  ];
  fs.writeFileSync(CSV_PATH, outCsv.join("\n") + "\n", "utf-8");

  for (const [rf, arr] of rulesByFile.entries()) {
    fs.writeFileSync(
      path.join(RULES_DIR, rf),
      JSON.stringify(arr, null, 2) + "\n",
      "utf-8"
    );
  }

  console.log(
    `Imported review verdicts from ${path.basename(targetFile)}: ${scnVerified} scenarios and ${ruleVerified} rules marked human_verified.`
  );

  execFileSync(
    process.execPath,
    [path.resolve(process.cwd(), "scripts/validate-scenarios.ts")],
    { stdio: "inherit" }
  );

  const byStatus = new Map<string, number>();
  for (const r of rows) {
    const st = r.label_status || "draft";
    byStatus.set(st, (byStatus.get(st) ?? 0) + 1);
  }
  console.log("Scenario label_status counts:", Object.fromEntries(byStatus));
}

main();
