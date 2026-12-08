import fs from "node:fs";
import path from "node:path";

export type SynonymMap = Record<string, string[]>;

let cachedSynonyms: SynonymMap | null = null;

export function loadSynonyms(synonymsPath?: string): SynonymMap {
  if (cachedSynonyms && !synonymsPath) return cachedSynonyms;
  const filePath =
    synonymsPath ?? path.resolve(process.cwd(), "data/rules/synonyms.json");
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8")) as SynonymMap;
  if (!synonymsPath) cachedSynonyms = parsed;
  return parsed;
}

export function expandQuery(
  query: string,
  synonymsPath?: string
): { expandedQuery: string; matchedTerms: string[] } {
  const map = loadSynonyms(synonymsPath);
  const lower = query.toLowerCase();
  const additions: string[] = [];
  const matchedTerms: string[] = [];

  for (const [everyday, legalTerms] of Object.entries(map)) {
    const escaped = everyday.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(lower)) {
      matchedTerms.push(`${everyday} -> ${legalTerms.join(", ")}`);
      for (const term of legalTerms) {
        if (!lower.includes(term.toLowerCase())) {
          additions.push(term);
        }
      }
    }
  }

  const uniqueAdditions = Array.from(new Set(additions));
  const expandedQuery =
    uniqueAdditions.length > 0
      ? `${query} ${uniqueAdditions.join(" ")}`
      : query;

  return { expandedQuery, matchedTerms };
}
