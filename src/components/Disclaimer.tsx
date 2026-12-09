import fs from "node:fs";
import path from "node:path";
import { DisclaimerClient } from "./DisclaimerClient";

function readSourceInfo(): { source: string; date: string } {
  const p = path.resolve(process.cwd(), "data/raw/SOURCE.md");
  if (!fs.existsSync(p)) {
    return { source: "Federal Negarit Gazette (Proclamation No. 1156/2019)", date: "unknown" };
  }
  const raw = fs.readFileSync(p, "utf-8");
  const srcMatch = raw.match(/\*\*Source:\*\*\s*(.+)/);
  const dateMatch = raw.match(/\*\*Download Date:\*\*\s*(.+)/);
  return {
    source: srcMatch ? srcMatch[1].trim() : "Abyssinia Law",
    date: dateMatch ? dateMatch[1].trim() : "unknown",
  };
}

export function Disclaimer() {
  const { source, date } = readSourceInfo();
  return <DisclaimerClient source={source} date={date} />;
}
