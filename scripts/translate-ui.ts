import fs from "node:fs";
import path from "node:path";
import { en, type TranslationKey } from "../src/i18n/en.ts";
import { generateTextWithUsage } from "../src/lib/gemini.ts";

const LEGALLY_IMPORTANT_KEYS: TranslationKey[] = [
  "legal_disclaimer_title",
  "legal_disclaimer_body",
  "legal_source_line",
  "law_text_english_note",
  "am_machine_translated_notice",
  "privacy_notice_api",
  "privacy_notice_browser",
  "banner_applies_yes",
  "banner_applies_unclear",
  "banner_applies_no",
  "gate_reason_applies",
  "gate_reason_household",
  "gate_reason_managerial",
  "gate_reason_public_service",
  "gate_reason_independent_contractor",
  "gate_reason_trainee",
  "gate_reason_religious_charitable",
  "gate_reason_diplomatic",
  "gate_reason_unsure",
  "verification_badge",
  "verification_details",
  "warning_unreviewed_rules",
  "warning_auto_checked_rules",
  "warning_partly_supported_rules",
  "home_banner_lead",
  "home_banner_body",
  "result_general_practice_badge",
  "result_no_rights_advice_note",
];

function extractPlaceholders(str: string): string[] {
  return [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[0]);
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function translateBatch(
  entries: [TranslationKey, string][]
): Promise<Record<string, string>> {
  const inputObj = Object.fromEntries(entries);
  const prompt = `Translate the following English UI strings for a legal information web app ("HigLeSira", covering Ethiopia's Labour Proclamation No. 1156/2019) into clear, natural Amharic (አማርኛ).

Rules:
1. Return ONLY a valid JSON object with the exact same keys as the input.
2. Preserve all placeholders like {source}, {date}, {count}, {removed}, {nonLegal}, {step}, {role}, {article}, {n} EXACTLY as written (in English letters inside curly braces).
3. Keep the brand name "HigLeSira", "BM25", "Gemini", and proclamation number "1156/2019" accurate.
4. Do NOT use emojis.
5. Keep translations concise and natural for Ethiopian Amharic UI buttons, labels, and legal-information notices.

Input JSON:
${JSON.stringify(inputObj, null, 2)}`;

  const res = await generateTextWithUsage(prompt, {
    temperature: 0,
    systemInstruction:
      "You are a precise English-to-Amharic UI translator. Output valid JSON only.",
  });

  const parsed = JSON.parse(stripJsonFence(res.text)) as Record<string, string>;
  return parsed;
}

async function main() {
  const allEntries = Object.entries(en) as [TranslationKey, string][];
  const translated: Partial<Record<TranslationKey, string>> = {};
  const batchSize = 35;

  for (let i = 0; i < allEntries.length; i += batchSize) {
    const batch = allEntries.slice(i, i + batchSize);
    console.log(
      `Translating batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(
        allEntries.length / batchSize
      )} (${batch.length} keys)...`
    );
    const out = await translateBatch(batch);
    for (const [k, eng] of batch) {
      const candidate = out[k];
      if (typeof candidate === "string" && candidate.trim().length > 0) {
        const expectedPh = extractPlaceholders(eng);
        const hasAllPh = expectedPh.every((ph) => candidate.includes(ph));
        if (hasAllPh) {
          translated[k] = candidate.trim();
        } else {
          console.warn(`Placeholder mismatch for ${k}, keeping fallback.`);
        }
      } else {
        console.warn(`Missing key ${k} in batch output.`);
      }
    }
  }

  const missingKeys: TranslationKey[] = [];
  const finalDict: Record<TranslationKey, string> = {} as Record<
    TranslationKey,
    string
  >;
  for (const [k, eng] of allEntries) {
    if (translated[k]) {
      finalDict[k] = translated[k]!;
    } else {
      missingKeys.push(k);
      finalDict[k] = eng;
    }
  }

  // Write src/i18n/am.ts
  const amLines = [
    `import type { Dictionary, TranslationKey } from "./en";`,
    ``,
    `export const AM_TRANSLATION_STATUS = "machine-translated, not yet reviewed" as const;`,
    ``,
    `export const amMeta: Record<TranslationKey, { status: typeof AM_TRANSLATION_STATUS }> = {`,
    ...allEntries.map(
      ([k]) => `  ${k}: { status: AM_TRANSLATION_STATUS },`
    ),
    `};`,
    ``,
    `export const am: Dictionary = ${JSON.stringify(finalDict, null, 2)};`,
    ``,
  ];
  fs.writeFileSync(
    path.resolve(process.cwd(), "src/i18n/am.ts"),
    amLines.join("\n"),
    "utf-8"
  );

  // Write src/i18n/am_review.md
  const legalSet = new Set<TranslationKey>(LEGALLY_IMPORTANT_KEYS);
  const legalEntries = LEGALLY_IMPORTANT_KEYS.map((k) => [k, en[k]] as const);
  const otherEntries = allEntries.filter(([k]) => !legalSet.has(k));

  const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const md: string[] = [
    `# Amharic UI Translation Review Sheet`,
    ``,
    `- **Status:** \`machine-translated, not yet reviewed\``,
    `- **Total keys:** ${allEntries.length}`,
    `- **Translated keys:** ${allEntries.length - missingKeys.length}`,
    `- **Missing / fallback keys:** ${missingKeys.length}${
      missingKeys.length > 0 ? ` (${missingKeys.join(", ")})` : ""
    }`,
    ``,
    `## 1. Legally Important Strings (Review First)`,
    ``,
    `| Key | English | Amharic | Status |`,
    `| :--- | :--- | :--- | :--- |`,
    ...legalEntries.map(
      ([k, eng]) =>
        `| \`${k}\` | ${esc(eng)} | ${esc(finalDict[k])} | machine-translated, not yet reviewed |`
    ),
    ``,
    `## 2. General UI, Navigation, Wizard, Explorer & Evaluation Strings`,
    ``,
    `| Key | English | Amharic | Status |`,
    `| :--- | :--- | :--- | :--- |`,
    ...otherEntries.map(
      ([k, eng]) =>
        `| \`${k}\` | ${esc(eng)} | ${esc(finalDict[k])} | machine-translated, not yet reviewed |`
    ),
    ``,
  ];

  fs.writeFileSync(
    path.resolve(process.cwd(), "src/i18n/am_review.md"),
    md.join("\n"),
    "utf-8"
  );

  console.log(
    `Done. Translated ${allEntries.length - missingKeys.length}/${allEntries.length} keys. Missing: ${missingKeys.length}`
  );
  if (missingKeys.length > 0) {
    console.log("Missing keys:", missingKeys);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
