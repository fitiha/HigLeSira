import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(
      `Missing ${envPath}. Copy .env.local.example to .env.local and set GEMINI_API_KEY.`
    );
  }

  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

async function main(): Promise<void> {
  loadEnvLocal();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is empty or not set in .env.local."
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  // 1. Embedding call
  const embedResponse = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: "Ethiopian Labour Proclamation No. 1156/2019",
  });

  const vector = embedResponse.embeddings?.[0]?.values ?? [];
  console.log("Embedding model: gemini-embedding-001");
  console.log("Embedding dimensions:", vector.length);
  console.log("Embedding preview (first 5):", vector.slice(0, 5));

  // 2. Short text generation call
  const genResponse = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents:
      "In one short sentence, what is Ethiopia's Labour Proclamation No. 1156/2019?",
  });

  console.log("\nGeneration model: gemini-3.5-flash-lite");
  console.log("Generation response:", genResponse.text);
}

main().catch((err: unknown) => {
  console.error("Error running Gemini test:", err);
  process.exit(1);
});
