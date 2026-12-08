import fs from "node:fs";
import path from "node:path";
import type { Article } from "./chunks.ts";
import { GENERATION_MODEL } from "./config.ts";
import { generateText } from "./gemini.ts";
import type { Situation, UserProfile } from "./profile.ts";

export interface TopicRoute {
  topics: Situation[];
  chapters: string[];
  chapters_display: string[];
  includeLimitationAndCourts: boolean;
  includePriorityOfClaims: boolean;
  usedLlmClassifier: boolean;
}

const DEADLINE_OR_CLAIM_RE =
  /\b(how long|deadline|time limit|limitation|expire|claim|claims|file|sue|court|complaint|dispute|within)\b/i;

const PRIORITY_RE = /\b(priority|payment order|order of payment|preferential)\b/i;
const ANNUAL_LEAVE_RE = /\b(annual)\b/i;
const SICK_LEAVE_RE = /\b(sick)\b/i;

/**
 * Fix obvious PDF chapter heading typos for display only while keeping raw `chapter` untouched.
 */
export function formatChapterDisplay(chapter: string): string {
  return chapter
    .replace(/\bCHPTER\b/g, "CHAPTER")
    .replace(/\bCHAPETER\b/g, "CHAPTER")
    .replace(/\bEMPLOYMET\b/g, "EMPLOYMENT");
}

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
  const womenAndSpecial = matchChapters(allChapters, [
    "WORKING CONDITIONS OF WOMEN",
    "SPECIAL LEAVES",
  ]);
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
    pregnancy_maternity: womenAndSpecial,
    injury: safetyAndInjury,
  };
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

async function classifyQuestionWithGemini(
  text: string,
  bypassCache = false
): Promise<Exclude<Situation, "other">[]> {
  if (!text.trim()) return [];
  const prompt = `Classify the following Ethiopian labour law question into one or more of these exact topic keys:
${VALID_TOPICS.join(", ")}

Return ONLY a JSON object of the form {"topics": ["..."]}. If none apply, return {"topics": []}.

Question: ${text}`;

  try {
    const raw = await generateText(prompt, {
      model: GENERATION_MODEL,
      temperature: 0,
      bypassCache,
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
  articlesPath?: string,
  bypassCache = false
): Promise<TopicRoute> {
  const allChapters = loadChaptersFromArticles(articlesPath);
  const map = getSituationChapterMap(articlesPath);

  const selectedTopics = profile.situations.filter(
    (s): s is Exclude<Situation, "other"> => s !== "other"
  );

  const combinedText = [profile.free_text, question].filter(Boolean).join(" ").trim();
  const classifiedTopics = await classifyQuestionWithGemini(
    combinedText,
    bypassCache
  );
  const usedLlmClassifier = combinedText.length > 0;

  const activeTopics = Array.from(
    new Set<Exclude<Situation, "other">>([...selectedTopics, ...classifiedTopics])
  );

  const chapterSet = new Set<string>();
  for (const t of activeTopics) {
    for (const ch of map[t] ?? []) {
      chapterSet.add(ch);
    }
  }

  // For pregnancy_maternity, add annual/sick leave only if question mentions them
  if (activeTopics.includes("pregnancy_maternity")) {
    if (ANNUAL_LEAVE_RE.test(combinedText)) {
      for (const ch of matchChapters(allChapters, ["ANNUAL LEAVE"])) {
        chapterSet.add(ch);
      }
    }
    if (SICK_LEAVE_RE.test(combinedText)) {
      for (const ch of matchChapters(allChapters, ["SICK LEAVE"])) {
        chapterSet.add(ch);
      }
    }
  }

  const includeLimitationAndCourts = DEADLINE_OR_CLAIM_RE.test(combinedText);
  if (includeLimitationAndCourts) {
    for (const ch of matchChapters(allChapters, [
      "PERIOD OF LIMITATION",
      "LABOUR COURTS",
    ])) {
      chapterSet.add(ch);
    }
  }

  const includePriorityOfClaims = PRIORITY_RE.test(combinedText);
  if (includePriorityOfClaims) {
    for (const ch of matchChapters(allChapters, ["PRIORITY OF CLAIMS"])) {
      chapterSet.add(ch);
    }
  }

  const chapters = Array.from(chapterSet);
  return {
    topics: activeTopics,
    chapters,
    chapters_display: chapters.map(formatChapterDisplay),
    includeLimitationAndCourts,
    includePriorityOfClaims,
    usedLlmClassifier,
  };
}
