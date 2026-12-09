import { NextResponse } from "next/server";
import { TRANSLATION_MODEL } from "@/lib/config";
import { generateTextWithUsage } from "@/lib/gemini";

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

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
    error: "Unable to translate your question right now. Please try again.",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      text?: unknown;
      free_text?: unknown;
    };
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const freeText =
      typeof body.free_text === "string" ? body.free_text.trim() : "";

    if (!text) {
      return NextResponse.json(
        { error: "Please enter a question to translate." },
        { status: 400 }
      );
    }

    const inputObj: Record<string, string> = { english: text };
    if (freeText) inputObj.free_text_english = freeText;

    const prompt = `Translate the user's workplace/labour-law question from Amharic (or mixed Amharic/English) into clear, accurate English.
If the input is already in English, return it cleanly in English.
CRITICAL: Preserve all numbers, durations, amounts, and dates EXACTLY (using Arabic digits 0-9). Do not add legal advice or extra facts.
Return ONLY valid JSON with keys: ${Object.keys(inputObj).join(", ")}.

Input JSON:
${JSON.stringify(inputObj)}`;

    // Privacy: bypass disk cache for all user text; never log user text.
    const res = await generateTextWithUsage(prompt, {
      model: TRANSLATION_MODEL,
      temperature: 0,
      bypassCache: true,
      systemInstruction:
        "Translate Amharic user questions to accurate English. Output valid JSON only.",
    });

    const parsed = JSON.parse(stripJsonFence(res.text)) as {
      english?: string;
      free_text_english?: string;
    };

    const english =
      typeof parsed.english === "string" && parsed.english.trim()
        ? parsed.english.trim()
        : text;

    return NextResponse.json({
      english,
      ...(freeText
        ? {
            free_text_english:
              typeof parsed.free_text_english === "string" &&
              parsed.free_text_english.trim()
                ? parsed.free_text_english.trim()
                : freeText,
          }
        : {}),
    });
  } catch (err: unknown) {
    const friendly = mapFriendlyError(err);
    return NextResponse.json(
      { error: friendly.error },
      { status: friendly.status }
    );
  }
}
