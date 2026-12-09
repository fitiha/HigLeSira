import { NextResponse } from "next/server";
import {
  translateAnswerWithGuard,
  type TranslatableAnswerPayload,
} from "@/lib/translationGuard";

function mapFriendlyError(err: unknown): { status: number; error: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return {
      status: 429,
      error:
        "The Gemini free-tier rate limit was reached. Please wait a few seconds and try again.",
    };
  }
  if (/ETIMEDOUT|ECONNRESET|ENOTFOUND|network|fetch failed/i.test(msg)) {
    return {
      status: 503,
      error:
        "Could not reach the Gemini API due to a temporary network issue. Please try again.",
    };
  }
  return {
    status: 500,
    error: "Unable to translate the answer right now.",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TranslatableAnswerPayload;
    if (typeof body?.summary !== "string") {
      return NextResponse.json(
        { error: "Invalid answer payload for translation." },
        { status: 400 }
      );
    }

    // Privacy: bypass disk cache for all user content; never log user text.
    const { translated, stats } = await translateAnswerWithGuard(
      {
        summary: body.summary,
        key_points_claims: Array.isArray(body.key_points_claims)
          ? body.key_points_claims
          : [],
        checklist_items: Array.isArray(body.checklist_items)
          ? body.checklist_items
          : [],
        deadlines_texts: Array.isArray(body.deadlines_texts)
          ? body.deadlines_texts
          : [],
        who_to_approach: Array.isArray(body.who_to_approach)
          ? body.who_to_approach
          : [],
        ...(typeof body.gate_reason === "string"
          ? { gate_reason: body.gate_reason }
          : {}),
        ...(Array.isArray(body.warnings) ? { warnings: body.warnings } : {}),
      },
      { bypassCache: true }
    );

    return NextResponse.json({ translated, stats });
  } catch (err: unknown) {
    const friendly = mapFriendlyError(err);
    return NextResponse.json(
      { error: friendly.error },
      { status: friendly.status }
    );
  }
}
