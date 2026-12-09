import fs from "node:fs";
import path from "node:path";
import { AboutClient, type SourceItem } from "@/components/AboutClient";

function parseSourceMd(): SourceItem[] {
  const p = path.resolve(process.cwd(), "data/raw/SOURCE.md");
  if (!fs.existsSync(p)) return [];
  const raw = fs.readFileSync(p, "utf-8");
  const items: SourceItem[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^-\s+\*\*(.+?):\*\*\s*(.+)$/);
    if (m) {
      items.push({
        label: m[1].trim(),
        value: m[2].trim().replace(/`/g, ""),
      });
    }
  }
  return items;
}

export default function AboutPage() {
  const sourceItems = parseSourceMd();
  return <AboutClient sourceItems={sourceItems} />;
}
