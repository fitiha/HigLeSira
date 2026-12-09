import { TRANSLATION_MODEL } from "./config.ts";
import { generateTextWithUsage } from "./gemini.ts";

export interface TranslatableAnswerPayload {
  summary: string;
  key_points_claims: string[];
  checklist_items: string[];
  deadlines_texts: string[];
  who_to_approach: string[];
  gate_reason?: string;
  warnings?: string[];
}

export interface GuardCheckResult {
  ok: boolean;
  reason?: string;
}

export interface TranslationGuardStats {
  passedFirstTry: number;
  passedAfterRetry: number;
  fellBackToEnglish: number;
  totalFields: number;
  fallbackFields: string[];
}

export function extractDigitMultiset(text: string): string[] {
  return [...text.matchAll(/\d+/g)].map((m) => m[0]).sort();
}

export function extractArticleRefMultiset(text: string): string[] {
  const refs: string[] = [];
  for (const m of text.matchAll(/\b(?:Article|Art\.?)\s*(\d+(?:\([^)]+\))?)/gi)) {
    refs.push(m[1].replace(/\s+/g, "").toLowerCase());
  }
  return refs.sort();
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function checkFieldFaithfulness(
  enText: string,
  amText: string
): GuardCheckResult {
  if (!amText || amText.trim().length === 0) {
    return { ok: false, reason: "Empty translation" };
  }
  if (!/[\u1200-\u137F]/.test(amText)) {
    return { ok: false, reason: "Missing Ethiopic characters" };
  }
  const enDigits = extractDigitMultiset(enText);
  const amDigits = extractDigitMultiset(amText);
  if (!sameMultiset(enDigits, amDigits)) {
    return {
      ok: false,
      reason: `Digit mismatch (expected [${enDigits.join(",")}], got [${amDigits.join(",")}])`,
    };
  }
  const enRefs = extractArticleRefMultiset(enText);
  const amRefs = extractArticleRefMultiset(amText);
  if (!sameMultiset(enRefs, amRefs)) {
    return {
      ok: false,
      reason: `Article ref mismatch (expected [${enRefs.join(",")}], got [${amRefs.join(",")}])`,
    };
  }
  return { ok: true };
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

async function callTranslateFields(
  fields: Record<string, string>,
  retryHint?: string,
  bypassCache = true
): Promise<Record<string, string>> {
  const prompt = `Translate ONLY the values of the following JSON object from English into clear, natural Amharic (አማርኛ) for Ethiopian labour law guidance.

STRICT RULES:
1. Output valid JSON with the EXACT same keys.
2. Use Arabic digits (0-9) for ALL numbers (never Ge'ez numerals).
3. Keep every number, time period, amount, and legal obligation word with the same strength ("must" -> አለበት/ይገባል, "may" -> ይችላል, "shall not" -> አይችልም/የለበትም).
4. Do NOT add or remove any legal content.
5. Keep all article references in the exact English form "Art. 43(1)" or "Art. 43" (do not translate "Art." or "Article" when it precedes a number; convert "Article 43(1)" to "Art. 43(1)" if needed, preserving the exact digits and parentheses).
${retryHint ? `\nPREVIOUS ATTEMPT FAILED FAITHFULNESS CHECK:\n${retryHint}\nFix these exact issues.\n` : ""}
Input JSON:
${JSON.stringify(fields, null, 2)}`;

  const res = await generateTextWithUsage(prompt, {
    model: TRANSLATION_MODEL,
    temperature: 0,
    bypassCache,
    systemInstruction:
      "You are a precise legal-information translator from English to Amharic. Return valid JSON only.",
  });

  return JSON.parse(stripJsonFence(res.text)) as Record<string, string>;
}

function normalizeArticleRefsForEn(text: string): string {
  return text.replace(/\bArticle\s+(\d+(?:\([^)]+\))?)/gi, "Art. $1");
}

export async function translateAnswerWithGuard(
  payload: TranslatableAnswerPayload,
  options: { bypassCache?: boolean } = {}
): Promise<{
  translated: TranslatableAnswerPayload;
  stats: TranslationGuardStats;
}> {
  const bypassCache = options.bypassCache ?? true;

  const flatEn: Record<string, string> = {};
  if (payload.summary) flatEn["summary"] = payload.summary;
  payload.key_points_claims.forEach((c, i) => {
    flatEn[`kp_${i}`] = c;
  });
  payload.checklist_items.forEach((c, i) => {
    flatEn[`chk_${i}`] = c;
  });
  payload.deadlines_texts.forEach((d, i) => {
    flatEn[`dl_${i}`] = d;
  });
  payload.who_to_approach.forEach((w, i) => {
    flatEn[`who_${i}`] = w;
  });
  if (payload.gate_reason) flatEn["gate_reason"] = payload.gate_reason;
  (payload.warnings ?? []).forEach((w, i) => {
    flatEn[`warn_${i}`] = w;
  });

  const keys = Object.keys(flatEn);
  if (keys.length === 0) {
    return {
      translated: payload,
      stats: {
        passedFirstTry: 0,
        passedAfterRetry: 0,
        fellBackToEnglish: 0,
        totalFields: 0,
        fallbackFields: [],
      },
    };
  }

  // Normalize "Article N" -> "Art. N" in the prompt copy so the model outputs "Art. N" consistently
  const promptFields: Record<string, string> = {};
  for (const k of keys) {
    promptFields[k] = normalizeArticleRefsForEn(flatEn[k]);
  }

  let firstAttempt: Record<string, string> = {};
  try {
    firstAttempt = await callTranslateFields(promptFields, undefined, bypassCache);
  } catch {
    firstAttempt = {};
  }

  const finalMap: Record<string, string> = {};
  const retryFields: Record<string, string> = {};
  const retryReasons: string[] = [];
  let passedFirstTry = 0;

  for (const k of keys) {
    const check = checkFieldFaithfulness(flatEn[k], firstAttempt[k] ?? "");
    if (check.ok) {
      finalMap[k] = firstAttempt[k].trim();
      passedFirstTry++;
    } else {
      retryFields[k] = promptFields[k];
      retryReasons.push(`${k}: ${check.reason}`);
    }
  }

  let passedAfterRetry = 0;
  const fallbackFields: string[] = [];

  if (Object.keys(retryFields).length > 0) {
    let secondAttempt: Record<string, string> = {};
    try {
      secondAttempt = await callTranslateFields(
        retryFields,
        retryReasons.join("; "),
        bypassCache
      );
    } catch {
      secondAttempt = {};
    }

    for (const k of Object.keys(retryFields)) {
      const check = checkFieldFaithfulness(flatEn[k], secondAttempt[k] ?? "");
      if (check.ok) {
        finalMap[k] = secondAttempt[k].trim();
        passedAfterRetry++;
      } else {
        finalMap[k] = flatEn[k];
        fallbackFields.push(k);
      }
    }
  }

  const translated: TranslatableAnswerPayload = {
    summary: finalMap["summary"] ?? payload.summary,
    key_points_claims: payload.key_points_claims.map(
      (c, i) => finalMap[`kp_${i}`] ?? c
    ),
    checklist_items: payload.checklist_items.map(
      (c, i) => finalMap[`chk_${i}`] ?? c
    ),
    deadlines_texts: payload.deadlines_texts.map(
      (d, i) => finalMap[`dl_${i}`] ?? d
    ),
    who_to_approach: payload.who_to_approach.map(
      (w, i) => finalMap[`who_${i}`] ?? w
    ),
    ...(payload.gate_reason
      ? { gate_reason: finalMap["gate_reason"] ?? payload.gate_reason }
      : {}),
    ...(payload.warnings
      ? {
          warnings: payload.warnings.map(
            (w, i) => finalMap[`warn_${i}`] ?? w
          ),
        }
      : {}),
  };

  return {
    translated,
    stats: {
      passedFirstTry,
      passedAfterRetry,
      fellBackToEnglish: fallbackFields.length,
      totalFields: keys.length,
      fallbackFields,
    },
  };
}
