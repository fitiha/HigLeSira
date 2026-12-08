import { NextResponse } from "next/server";
import { runPipeline } from "@/lib/generate";
import { validateProfile } from "@/lib/profile";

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
        "Could not reach the Gemini API due to a temporary network issue. Please check your connection and try again.",
    };
  }
  if (/GEMINI_API_KEY/i.test(msg)) {
    return {
      status: 500,
      error:
        "Server API key is not configured. Add GEMINI_API_KEY to .env.local and restart the server.",
    };
  }
  return {
    status: 500,
    error: "Unable to process your request right now. Please try again.",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      profile?: unknown;
      question?: unknown;
    };

    const profile = validateProfile(body.profile);
    const question =
      typeof body.question === "string" ? body.question.trim() : "";

    if (!question) {
      return NextResponse.json(
        { error: "Please enter a question about your situation." },
        { status: 400 }
      );
    }

    // Privacy: bypass disk cache for user questions/free_text; never log user text.
    const result = await runPipeline("v3", profile, question, {
      bypassCache: true,
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith("Invalid ")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const friendly = mapFriendlyError(err);
    return NextResponse.json(
      { error: friendly.error },
      { status: friendly.status }
    );
  }
}
