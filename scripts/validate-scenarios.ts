import fs from "node:fs";
import path from "node:path";
import type { Article } from "../src/lib/chunks.ts";

const CSV_PATH = path.resolve(process.cwd(), "data/eval/scenarios_template.csv");
const ARTICLES_PATH = path.resolve(process.cwd(), "data/processed/articles.json");
const OUT_JSON_PATH = path.resolve(process.cwd(), "data/eval/scenarios.json");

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

function main(): void {
  const articles = JSON.parse(fs.readFileSync(ARTICLES_PATH, "utf-8")) as Article[];
  const validArticleNumbers = new Set(articles.map((a) => a.article_number));

  const rawLines = fs
    .readFileSync(CSV_PATH, "utf-8")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);

  if (rawLines.length < 2) {
    throw new Error("CSV must contain a header row and at least one scenario row.");
  }

  const headers = parseCsvLine(rawLines[0]);
  const scenarios = [];
  const pendingIds: string[] = [];
  let verifiedCount = 0;
  let draftCount = 0;

  for (let rowIdx = 1; rowIdx < rawLines.length; rowIdx++) {
    const values = parseCsvLine(rawLines[rowIdx]);
    if (values.length !== headers.length) {
      throw new Error(
        `Row ${rowIdx + 1} has ${values.length} columns, expected ${headers.length}.`
      );
    }

    const row: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      row[h] = values[i];
    });

    if (!["dev", "heldout"].includes(String(row.split ?? ""))) {
      throw new Error(
        `Scenario '${String(row.id)}' has invalid split value: ${String(row.split)} (expected 'dev' or 'heldout')`
      );
    }

    if (!["yes", "no", "unclear"].includes(String(row.applies))) {
      throw new Error(
        `Scenario '${String(row.id)}' has invalid applies value: ${String(row.applies)}`
      );
    }

    const labelStatus = String(row.label_status ?? "draft");
    if (
      ![
        "draft",
        "ai_checked",
        "needs_review",
        "human_verified",
        "verified",
      ].includes(labelStatus)
    ) {
      throw new Error(
        `Scenario '${String(row.id)}' has invalid label_status: ${labelStatus}`
      );
    }

    const goldRaw = String(row.gold_articles ?? "").trim();
    if (!goldRaw) {
      pendingIds.push(String(row.id));
      continue;
    }

    const goldNums = goldRaw
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s));

    for (const num of goldNums) {
      if (!Number.isInteger(num) || !validArticleNumbers.has(num)) {
        throw new Error(
          `Scenario '${String(row.id)}' references invalid gold article: ${num}`
        );
      }
    }

    const goldDeadlineRaw = String(row.gold_deadline_articles ?? "");
    const goldDeadlineNums = goldDeadlineRaw
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => Number(s));

    for (const num of goldDeadlineNums) {
      if (!Number.isInteger(num) || !validArticleNumbers.has(num)) {
        throw new Error(
          `Scenario '${String(row.id)}' references invalid gold deadline article: ${num}`
        );
      }
    }

    row.gold_articles = goldNums;
    row.gold_deadline_articles = goldDeadlineNums;
    row.situations = String(row.situations ?? "")
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (labelStatus === "human_verified" || labelStatus === "verified") {
      verifiedCount += 1;
    } else {
      draftCount += 1;
    }

    scenarios.push(row);
  }

  fs.writeFileSync(
    OUT_JSON_PATH,
    JSON.stringify(scenarios, null, 2) + "\n",
    "utf-8"
  );
  console.log(
    `Validated ${scenarios.length} scenarios (verified=${verifiedCount}, draft=${draftCount}) against ${validArticleNumbers.size} articles -> ${OUT_JSON_PATH}`
  );
  console.log(
    `Pending labels (empty gold_articles): ${pendingIds.length}${pendingIds.length > 0 ? ` (${pendingIds.join(", ")})` : ""}`
  );
}

main();
