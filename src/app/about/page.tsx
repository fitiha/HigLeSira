import fs from "node:fs";
import path from "node:path";
import { AboutClient } from "@/components/AboutClient";

function readSourceMd(): string {
  const p = path.resolve(process.cwd(), "data/raw/SOURCE.md");
  if (!fs.existsSync(p)) return "Source record not found.";
  return fs.readFileSync(p, "utf-8");
}

export default function AboutPage() {
  const sourceText = readSourceMd();
  return <AboutClient sourceText={sourceText} />;
}
