import fs from "node:fs";
import path from "node:path";
import type { Article } from "./chunks.ts";
import { GENERATION_MODEL } from "./config.ts";
import { generateText } from "./gemini.ts";
import type { Situation, UserProfile } from "./profile.ts";

export interface TopicRoute {
  topics: Situation[];
  chapters: string[];
  includeLimitationAndDisputes: boolean;
  usedLlmClassifier: boolean;
}

const DEADLINE_OR_CLAIM_RE =
  /\b(how long|deadline|time limit|limitation|expire|claim|claims|file|sue|court|complaint|dispute|within)\b/i;

function loadChaptersFromArticles(articlesPath?: string): string[] {
  const filePath =
    articlesPath ?? path.resolve(process.cwd(), "data/processed/articles.json");
  const articles = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Article[];
  const set = new Set<string>();
  for (const a of articles) {
    if (a.chapter) set.add(a.chapter);
  }
  return Array.from(set);
}

function matchChapters(allChapters: string[], substrings: string[]): string[] {
  return allChapters.filter((ch) =>
    substrings.some((sub) => ch.toUpperCase().includes(sub.toUpperCase()))
  );
}

/**
 * Derive situation -> chapter mapping dynamically from data/processed/articles.json.
 */
export function getSituationChapterMap(
  articlesPath?: string
): Record<Exclude<Situation, "other">, string[]> {
  const allChapters = loadChaptersFromArticles(articlesPath);

  const termination = matchChapters(allChapters, [
    "TERMINATION OF EMPLOYMET RELATIONS",
    "COMMON PROVISIONS WITH RESPECT TO TERMINATION",
  ]);
  const wages = matchChapters(allChapters, [
    "DETERMINATION OF WAGES",
    "MODE AND EXECUTION OF PAYMENT",
  ]);
  const hours = matchChapters(allChapters, ["CHAPTER ONE - HOURS OF WORK"]);
  const leaves = matchChapters(allChapters, [
    "ANNUAL LEAVE",
    "SPECIAL LEAVES",
    "SICK LEAVE",
  ]);
  const women = matchChapters(allChapters, ["WORKING CONDITIONS OF WOMEN"]);
  const safetyAndInjury = matchChapters(allChapters, [
    "PREVENTIVE MEASURES",
    "OCCUPATIONAL INJURIES",
    "BENEFITS IN THE CASE OF EMPLOYMENT INJURIES",
  ]);

  return {
    dismissed: termination,
    resigning: termination,
    unpaid_wages: wages,
    overtime: hours,
    leave: leaves,
    pregnancy_maternity: Array.from(new Set([...women, ...leaves])),
    injury: safetyAndInjury,
  };
}

export function getLimitationAndDisputeChapters(articlesPath?: string): string[] {
  const allChapters = loadChaptersFromArticles(articlesPath);
  return matchChapters(allChapters, [
    "PERIOD OF LIMITATION",
    "PRIORITY OF CLAIMS",
    "CHAPTER ONE - GENERAL",
    "LABOUR COURTS",
    "ALTERNATIVE DISPUTE SETTLEMENT",
    "THE LABOUR RELATIONS BOARD",
  ]);
}

const VALID_TOPICS: Exclude<Situation, "other">[] = [
  "dismissed",
  "unpaid_wages",
  "overtime",
  "leave",
  "resigning",
  "pregnancy_maternity",
  "injury",
];

async function classifyFreeTextWithGemini(
  text: string
): Promise<Exclude<Situation, "other">[]> {
  const prompt = `Classify the following Ethiopian labour law question into one or more of these exact topic keys:
${VALID_TOPICS.join(", ")}

Return ONLY a JSON object of the form {"topics": ["..."]}. If none apply, return {"topics": []}.

Question: ${text}`;

  try {
    const raw = await generateText(prompt, {
      model: GENERATION_MODEL,
      temperature: 0,
    });
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return [];
    const parsed = JSON.parse(match[0]) as { topics?: unknown };
    if (!Array.isArray(parsed.topics)) return [];
    return parsed.topics.filter(
      (t): t is Exclude<Situation, "other"> =>
        typeof t === "string" &&
        (VALID_TOPICS as readonly string[]).includes(t)
    );
  } catch {
    return [];
  }
}

export async function routeProfileToChapters(
  profile: UserProfile,
  question: string,
  articlesPath?: string
): Promise<TopicRoute> {
  const map = getSituationChapterMap(articlesPath);
  const selectedTopics = profile.situations.filter(
    (s): s is Exclude<Situation, "other"> => s !== "other"
  );

  let usedLlmClassifier = false;
  let activeTopics: Exclude<Situation, "other">[] = [...selectedTopics];

  if (activeTopics.length === 0) {
    const textToClassify = [profile.free_text, question].filter(Boolean).join(" ").trim();
    if (textToClassify) {
      activeTopics = await classifyFreeTextWithGemini(textToClassify);
      usedLlmClassifier = true;
    }
  }

  const chapterSet = new Set<string>();
  for (const t of activeTopics) {
    for (const ch of map[t] ?? []) {
      chapterSet.add(ch);
    }
  }

  const combinedText = `${profile.free_text ?? ""} ${question}`;
  const includeLimitationAndDisputes = DEADLINE_OR_CLAIM_RE.test(combinedText);
  if (includeLimitationAndDisputes) {
    for (const ch of getLimitationAndDisputeChapters(articlesPath)) {
      chapterSet.add(ch);
    }
  }

  return {
    topics: activeTopics,
    chapters: Array.from(chapterSet),
    includeLimitationAndDisputes,
    usedLlmClassifier,
  };
}
