import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

function parseCsv(filePath: string): Record<string, string>[] {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf-8").trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  if (lines.length < 2) return [];

  const splitRow = (line: string): string[] => {
    const cols: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cols.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur);
    return cols;
  };

  const headers = splitRow(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? "";
    });
    return obj;
  });
}

export async function GET() {
  const resultsDir = path.resolve(process.cwd(), "results");
  const summaryPath = path.join(resultsDir, "summary.csv");
  const byTopicPath = path.join(resultsDir, "by_topic.csv");
  const ablationPath = path.join(resultsDir, "ablation.csv");
  const perScenarioPath = path.join(resultsDir, "per_scenario.csv");
  const scenariosPath = path.resolve(
    process.cwd(),
    "data/eval/scenarios.json"
  );

  if (!fs.existsSync(summaryPath)) {
    return NextResponse.json({ available: false });
  }

  const summary = parseCsv(summaryPath);
  const byTopic = parseCsv(byTopicPath);
  const ablation = parseCsv(ablationPath);
  const perScenario = parseCsv(perScenarioPath);
  const scenarios = fs.existsSync(scenariosPath)
    ? (JSON.parse(fs.readFileSync(scenariosPath, "utf-8")) as Record<
        string,
        unknown
      >[])
    : [];

  const rawOutputs: Record<string, Record<string, unknown>> = {};
  for (const s of scenarios) {
    const id = String(s.id ?? "");
    if (!id) continue;
    rawOutputs[id] = {};
    for (const v of ["v1", "v2", "v3"]) {
      const p = path.join(resultsDir, "raw", v, `${id}.json`);
      if (fs.existsSync(p)) {
        rawOutputs[id][v] = JSON.parse(fs.readFileSync(p, "utf-8"));
      }
    }
  }

  return NextResponse.json({
    available: true,
    summary,
    byTopic,
    ablation,
    perScenario,
    scenarios,
    rawOutputs,
  });
}
