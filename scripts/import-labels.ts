import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";

const VERIFICATION_PATH = path.resolve(
  process.cwd(),
  "data/eval/label_verification.md"
);
const CSV_PATH = path.resolve(process.cwd(), "data/eval/scenarios_template.csv");
const ARTICLES_PATH = path.resolve(
  process.cwd(),
  "data/processed/articles.json"
);

interface VerificationEntry {
  id: string;
  verdictRaw: string;
  changeArticlesRaw: string;
  missingArticlesRaw: string;
  appliesRaw: string;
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

function parseVerificationSheet(content: string): VerificationEntry[] {
  const entries: VerificationEntry[] = [];
  let current: VerificationEntry | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    const headerMatch = line.match(/^##\s+([^\s|]+)/);
    if (headerMatch) {
      if (current) entries.push(current);
      current = {
        id: headerMatch[1].trim(),
        verdictRaw: "",
        changeArticlesRaw: "",
        missingArticlesRaw: "",
        appliesRaw: "",
      };
      continue;
    }
    if (!current) continue;

    if (line.startsWith("Verdict:")) {
      current.verdictRaw = line.slice("Verdict:".length).trim();
    } else if (line.startsWith("If CHANGE, correct gold articles:")) {
      current.changeArticlesRaw = line
        .slice("If CHANGE, correct gold articles:".length)
        .trim();
    } else if (line.startsWith("Missing articles a good answer must cite:")) {
      current.missingArticlesRaw = line
        .slice("Missing articles a good answer must cite:".length)
        .trim();
    } else if (line.startsWith("Applies (yes/no/unclear):")) {
      current.appliesRaw = line
        .slice("Applies (yes/no/unclear):".length)
        .trim()
        .toLowerCase();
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
  const articles = JSON.parse(
    fs.readFileSync(ARTICLES_PATH, "utf-8")
  ) as Article[];
  const validArticles = new Set(articles.map((a) => a.article_number));

  const entries = parseVerificationSheet(
    fs.readFileSync(VERIFICATION_PATH, "utf-8")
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
  let verifiedNow = 0;
  let changedNow = 0;

  for (const entry of entries) {
    const row = rowById.get(entry.id);
    if (!row) {
      errors.push(`${entry.id}: scenario id not found in scenarios_template.csv`);
      continue;
    }

    const vUpper = entry.verdictRaw.toUpperCase();
    // Blank or untouched template placeholder ("OK / CHANGE") stays draft
    if (!vUpper || vUpper === "OK / CHANGE") {
      continue;
    }

    if (vUpper !== "OK" && vUpper !== "CHANGE") {
      errors.push(
        `${entry.id}: invalid Verdict '${entry.verdictRaw}' (expected OK or CHANGE)`
      );
      continue;
    }

    if (entry.appliesRaw) {
      if (!["yes", "no", "unclear"].includes(entry.appliesRaw)) {
        errors.push(
          `${entry.id}: invalid Applies '${entry.appliesRaw}' (expected yes, no, or unclear)`
        );
        continue;
      }
      row.applies = entry.appliesRaw;
    }

    if (vUpper === "OK") {
      const missingParsed = parseArticleList(
        entry.missingArticlesRaw,
        validArticles,
        entry.id,
        "Missing articles"
      );
      if (missingParsed.error) {
        errors.push(missingParsed.error);
        continue;
      }
      if (missingParsed.nums.length > 0) {
        const existing = row.gold_articles
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map(Number);
        const merged = Array.from(new Set([...existing, ...missingParsed.nums]));
        row.gold_articles = merged.join(";");
      }
      row.label_status = "verified";
      verifiedNow += 1;
      continue;
    }

    // Verdict === CHANGE
    const changedParsed = parseArticleList(
      entry.changeArticlesRaw,
      validArticles,
      entry.id,
      "If CHANGE, correct gold articles"
    );
    if (changedParsed.error) {
      errors.push(changedParsed.error);
      continue;
    }
    const missingParsed = parseArticleList(
      entry.missingArticlesRaw,
      validArticles,
      entry.id,
      "Missing articles"
    );
    if (missingParsed.error) {
      errors.push(missingParsed.error);
      continue;
    }

    const finalGold = Array.from(
      new Set([...changedParsed.nums, ...missingParsed.nums])
    );
    if (finalGold.length === 0) {
      errors.push(
        `${entry.id}: Verdict is CHANGE but no corrected gold articles were provided`
      );
      continue;
    }

    row.gold_articles = finalGold.join(";");
    row.label_status = "verified";
    changedNow += 1;
  }

  if (errors.length > 0) {
    console.error("Validation errors in label_verification.md:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const outLines = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h] ?? "")).join(",")),
  ];
  fs.writeFileSync(CSV_PATH, outLines.join("\n") + "\n", "utf-8");

  console.log(
    `Processed label_verification.md: ${verifiedNow} marked verified (OK), ${changedNow} updated & verified (CHANGE).`
  );

  execFileSync(
    process.execPath,
    [path.resolve(process.cwd(), "scripts/validate-scenarios.ts")],
    { stdio: "inherit" }
  );

  const splitCounts = new Map<string, { verified: number; draft: number }>();
  const topicCounts = new Map<string, { verified: number; draft: number }>();

  for (const r of rows) {
    const isVer = r.label_status === "verified";
    const sp = splitCounts.get(r.split) ?? { verified: 0, draft: 0 };
    if (isVer) sp.verified += 1;
    else sp.draft += 1;
    splitCounts.set(r.split, sp);

    const tp = topicCounts.get(r.topic) ?? { verified: 0, draft: 0 };
    if (isVer) tp.verified += 1;
    else tp.draft += 1;
    topicCounts.set(r.topic, tp);
  }

  console.log("\nCounts per split:");
  for (const [sp, c] of splitCounts.entries()) {
    console.log(`  ${sp}: verified=${c.verified}, draft=${c.draft}`);
  }
  console.log("\nCounts per topic:");
  for (const [tp, c] of Array.from(topicCounts.entries()).sort()) {
    console.log(`  ${tp}: verified=${c.verified}, draft=${c.draft}`);
  }
}

main();
