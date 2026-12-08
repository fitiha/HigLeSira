import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";

const SHEET_PATH = path.resolve(process.cwd(), "data/eval/labeling_sheet.md");
const CSV_PATH = path.resolve(process.cwd(), "data/eval/scenarios_template.csv");
const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");

interface ParsedEntry {
  id: string;
  goldRaw: string;
  appliesRaw: string;
  deadlineRaw: string;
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

function parseLabelingSheet(content: string): ParsedEntry[] {
  const entries: ParsedEntry[] = [];
  let current: ParsedEntry | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    const headerMatch = line.match(/^###\s+([^\s|]+)/);
    if (headerMatch) {
      if (current) entries.push(current);
      current = {
        id: headerMatch[1].trim(),
        goldRaw: "",
        appliesRaw: "",
        deadlineRaw: "",
      };
      continue;
    }
    if (!current) continue;

    if (line.startsWith("Gold articles:")) {
      current.goldRaw = line.slice("Gold articles:".length).trim();
    } else if (line.startsWith("Applies:")) {
      current.appliesRaw = line.slice("Applies:".length).trim().toLowerCase();
    } else if (line.startsWith("Deadline article (if any):")) {
      current.deadlineRaw = line
        .slice("Deadline article (if any):".length)
        .trim();
    }
  }
  if (current) entries.push(current);
  return entries;
}

function parseArticleList(
  raw: string,
  validArticles: Set<number>,
  id: string,
  fieldName: string
): { nums: number[]; error: string | null } {
  const cleaned = raw.trim();
  if (!cleaned || /^(none|n\/a|-)$/i.test(cleaned)) {
    return { nums: [], error: null };
  }

  const tokens = cleaned.split(/[;,|\s]+/).filter(Boolean);
  const nums: number[] = [];
  for (const tok of tokens) {
    if (!/^\d+$/.test(tok)) {
      return {
        nums: [],
        error: `${id}: malformed ${fieldName} token '${tok}'`,
      };
    }
    const n = Number(tok);
    if (!validArticles.has(n)) {
      return {
        nums: [],
        error: `${id}: ${fieldName} references non-existent Article ${n}`,
      };
    }
    if (!nums.includes(n)) nums.push(n);
  }
  return { nums, error: null };
}

function main(): void {
  const force = process.argv.includes("--force");

  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];
  const validArticles = new Set(articles.map((a) => a.article_number));

  const sheetEntries = parseLabelingSheet(
    fs.readFileSync(SHEET_PATH, "utf-8")
  );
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
  const errors: string[] = [];
  let updatedCount = 0;
  let skippedExisting = 0;

  for (const entry of sheetEntries) {
    const row = rowById.get(entry.id);
    if (!row) {
      errors.push(`${entry.id}: scenario id not found in scenarios_template.csv`);
      continue;
    }

    const hasGold = entry.goldRaw.length > 0;
    const hasApplies = entry.appliesRaw.length > 0;
    const hasDeadline = entry.deadlineRaw.length > 0;

    if (!hasGold && !hasApplies && !hasDeadline) {
      continue;
    }

    if (hasGold && !hasApplies) {
      errors.push(`${entry.id}: 'Gold articles' is filled but 'Applies' is missing`);
      continue;
    }
    if (hasApplies && !hasGold) {
      errors.push(`${entry.id}: 'Applies' is filled but 'Gold articles' is missing`);
      continue;
    }

    if (hasApplies && !["yes", "no", "unclear"].includes(entry.appliesRaw)) {
      errors.push(
        `${entry.id}: invalid Applies value '${entry.appliesRaw}' (expected yes, no, or unclear)`
      );
      continue;
    }

    const goldParsed = parseArticleList(
      entry.goldRaw,
      validArticles,
      entry.id,
      "Gold articles"
    );
    if (goldParsed.error) {
      errors.push(goldParsed.error);
      continue;
    }
    if (goldParsed.nums.length === 0) {
      errors.push(`${entry.id}: Gold articles cannot be empty when Applies is set`);
      continue;
    }

    const dlParsed = parseArticleList(
      entry.deadlineRaw,
      validArticles,
      entry.id,
      "Deadline article"
    );
    if (dlParsed.error) {
      errors.push(dlParsed.error);
      continue;
    }

    if (row.gold_articles.trim() && !force) {
      skippedExisting += 1;
      continue;
    }

    row.gold_articles = goldParsed.nums.join(";");
    row.applies = entry.appliesRaw;
    row.gold_deadline_articles = dlParsed.nums.join(";");
    if (row.notes === "draft, gold labels pending") {
      row.notes = "";
    }
    updatedCount += 1;
  }

  if (errors.length > 0) {
    console.error("Malformed or missing entries detected:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const outLines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h] ?? "")).join(",")),
  ];
  fs.writeFileSync(CSV_PATH, outLines.join("\n") + "\n", "utf-8");

  console.log(
    `Imported ${updatedCount} scenario(s) into scenarios_template.csv (skipped ${skippedExisting} already-labelled; pass --force to overwrite).`
  );

  // Run validate-scenarios.ts
  execFileSync(
    process.execPath,
    [path.resolve(process.cwd(), "scripts/validate-scenarios.ts")],
    { stdio: "inherit" }
  );

  // Print labelled vs pending counts per split and per topic
  const splitCounts = new Map<string, { labeled: number; pending: number }>();
  const topicCounts = new Map<string, { labeled: number; pending: number }>();

  for (const r of rows) {
    const isLabeled = r.gold_articles.trim().length > 0;
    const sp = splitCounts.get(r.split) ?? { labeled: 0, pending: 0 };
    if (isLabeled) sp.labeled += 1;
    else sp.pending += 1;
    splitCounts.set(r.split, sp);

    const tp = topicCounts.get(r.topic) ?? { labeled: 0, pending: 0 };
    if (isLabeled) tp.labeled += 1;
    else tp.pending += 1;
    topicCounts.set(r.topic, tp);
  }

  console.log("\nCounts per split:");
  for (const [sp, c] of splitCounts.entries()) {
    console.log(`  ${sp}: labeled=${c.labeled}, pending=${c.pending}`);
  }
  console.log("\nCounts per topic:");
  for (const [tp, c] of Array.from(topicCounts.entries()).sort()) {
    console.log(`  ${tp}: labeled=${c.labeled}, pending=${c.pending}`);
  }
}

main();
