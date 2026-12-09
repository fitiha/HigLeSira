import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { computeRelatedArticles } from "@/adapt/related";
import { assessApplicability } from "@/lib/applicability";
import type { Article } from "@/lib/chunks";
import { validateProfile } from "@/lib/profile";
import { formatChapterDisplay, getSituationChapterMap } from "@/lib/router";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawArts = (searchParams.get("articles") ?? "")
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 193);
  const chapter = searchParams.get("chapter") || null;
  const related = computeRelatedArticles(rawArts, chapter, 4);
  return NextResponse.json({ related });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { profile?: unknown };
    const profile = validateProfile(body.profile);
    const gate = assessApplicability(profile);

    const articlesPath = path.resolve(
      process.cwd(),
      "data/processed/articles.json"
    );
    const articles = JSON.parse(
      fs.readFileSync(articlesPath, "utf-8")
    ) as Article[];

    const chapterMap = getSituationChapterMap(articlesPath);
    const recChapters = new Set<string>();
    for (const sit of profile.situations) {
      if (sit === "other") continue;
      for (const ch of chapterMap[sit] ?? []) {
        recChapters.add(ch);
      }
    }
    const recChaptersDisplay = Array.from(recChapters).map((c) =>
      formatChapterDisplay(c)
    );

    const ranked = articles.map((a) => {
      const chDisp = a.chapter ? formatChapterDisplay(a.chapter) : null;
      let tier: "recommended" | "maybe" | "not_relevant" = "not_relevant";
      let reason = "Other chapter";

      if (gate.result !== "applies") {
        if (a.article_number === 2 || a.article_number === 3) {
          tier = "recommended";
          reason = `Explains scope for ${profile.work_type.replace(/_/g, " ")}`;
        } else {
          tier = "not_relevant";
          reason = "Outside main proclamation scope for your work type";
        }
      } else if (a.chapter && recChapters.has(a.chapter)) {
        tier = "recommended";
        reason = `Matches your situation (${chDisp ?? a.chapter})`;
      } else if (
        a.article_number === 2 ||
        a.article_number === 3 ||
        a.article_number === 163
      ) {
        tier = "maybe";
        reason = "General scope or claim time-limit rule";
      }

      return {
        article_number: a.article_number,
        title: a.title,
        part: a.part,
        chapter: a.chapter,
        chapter_display: chDisp,
        tier,
        reason,
      };
    });

    const tierRank = { recommended: 0, maybe: 1, not_relevant: 2 };
    ranked.sort(
      (a, b) =>
        tierRank[a.tier] - tierRank[b.tier] ||
        a.article_number - b.article_number
    );

    return NextResponse.json({
      gate_result: gate.result,
      recommended_chapters: recChaptersDisplay,
      articles: ranked,
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith("Invalid ")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Unable to rank articles." },
      { status: 500 }
    );
  }
}
