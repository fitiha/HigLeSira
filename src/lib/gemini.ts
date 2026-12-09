import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { EMBEDDING_MODEL, GENERATION_MODEL } from "./config.ts";

const CACHE_DIR = path.resolve(process.cwd(), "data/cache");
const DEFAULT_EMBED_DELAY_MS = Number(process.env.GEMINI_MIN_DELAY_MS ?? "650");
const DEFAULT_GENERATE_DELAY_MS = Number(process.env.GEMINI_GEN_DELAY_MS ?? "4200");
const MAX_RETRIES = 6;

let envLoaded = false;
let clientInstance: GoogleGenAI | null = null;
let lastApiCallAt = 0;

function ensureEnvLocalLoaded(): void {
  if (envLoaded) return;
  envLoaded = true;

  if (process.env.GEMINI_API_KEY) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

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

function getClient(): GoogleGenAI {
  if (clientInstance) return clientInstance;
  ensureEnvLocalLoaded();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env.local before calling Gemini."
    );
  }
  clientInstance = new GoogleGenAI({ apiKey });
  return clientInstance;
}

function cacheKey(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

function readCache<T>(key: string): T | null {
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  fs.writeFileSync(filePath, JSON.stringify(value), "utf-8");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getHttpStatus(err: unknown): number | null {
  if (typeof err === "object" && err !== null && "status" in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === "number") return s;
  }
  return null;
}

function isRetryableError(err: unknown): boolean {
  const status = getHttpStatus(err);
  if (status === 429 || (status !== null && status >= 500 && status < 600)) {
    return true;
  }
  if (err instanceof Error) {
    return /429|RESOURCE_EXHAUSTED|503|502|500|ETIMEDOUT|ECONNRESET/i.test(
      err.message
    );
  }
  return false;
}

function parseRetryDelayMs(err: unknown): number | null {
  if (err instanceof Error) {
    const m1 = err.message.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
    if (m1) return Math.ceil(Number(m1[1]) * 1000) + 1000;
    const m2 = err.message.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    if (m2) return Number(m2[1]) * 1000 + 1000;
  }
  return null;
}

async function callWithRateLimitAndRetry<T>(
  fn: () => Promise<T>,
  minDelayMs: number
): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const now = Date.now();
    const waitMs = Math.max(0, lastApiCallAt + minDelayMs - now);
    if (waitMs > 0) {
      await sleep(waitMs);
    }

    lastApiCallAt = Date.now();
    try {
      return await fn();
    } catch (err: unknown) {
      if (!isRetryableError(err) || attempt === MAX_RETRIES) {
        throw err;
      }
      const serverDelay = parseRetryDelayMs(err);
      const expBackoff =
        Math.min(60000, 2000 * 2 ** attempt) + Math.floor(Math.random() * 500);
      const backoffMs = serverDelay ? Math.max(serverDelay, expBackoff) : expBackoff;
      await sleep(backoffMs);
    }
  }
  throw new Error("Unreachable retry loop exit");
}

export interface EmbedOptions {
  model?: string;
  taskType?: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";
  outputDimensionality?: number;
  title?: string;
  minDelayMs?: number;
  bypassCache?: boolean;
}

export async function embedText(
  text: string,
  options: EmbedOptions = {}
): Promise<number[]> {
  const model = options.model ?? EMBEDDING_MODEL;
  const taskType = options.taskType ?? "RETRIEVAL_DOCUMENT";
  const outputDimensionality = options.outputDimensionality ?? 768;
  const minDelayMs = options.minDelayMs ?? DEFAULT_EMBED_DELAY_MS;
  const bypassCache = options.bypassCache ?? false;

  const key = cacheKey({
    kind: "embed",
    model,
    taskType,
    outputDimensionality,
    title: options.title ?? null,
    text,
  });

  if (!bypassCache) {
    const cached = readCache<{ values: number[] }>(key);
    if (cached && Array.isArray(cached.values)) {
      return cached.values;
    }
  }

  const ai = getClient();
  const values = await callWithRateLimitAndRetry(async () => {
    const res = await ai.models.embedContent({
      model,
      contents: text,
      config: {
        taskType,
        outputDimensionality,
        ...(options.title ? { title: options.title } : {}),
      },
    });
    const vec = res.embeddings?.[0]?.values;
    if (!vec || vec.length === 0) {
      throw new Error(`Empty embedding returned by ${model}`);
    }
    return vec;
  }, minDelayMs);

  if (!bypassCache) {
    writeCache(key, { values });
  }
  return values;
}

export interface GenerateOptions {
  model?: string;
  systemInstruction?: string;
  temperature?: number;
  minDelayMs?: number;
  bypassCache?: boolean;
}

export interface TokenUsage {
  prompt_tokens: number;
  output_tokens: number;
  total_tokens: number;
}

export interface GenerateResult {
  text: string;
  usage: TokenUsage;
}

export async function generateTextWithUsage(
  prompt: string,
  options: GenerateOptions = {}
): Promise<GenerateResult> {
  const model = options.model ?? GENERATION_MODEL;
  const minDelayMs = options.minDelayMs ?? DEFAULT_GENERATE_DELAY_MS;
  const bypassCache = options.bypassCache ?? false;

  const key = cacheKey({
    kind: "generate_v2",
    model,
    systemInstruction: options.systemInstruction ?? null,
    temperature: options.temperature ?? null,
    prompt,
  });

  if (!bypassCache) {
    const cached = readCache<GenerateResult>(key);
    if (cached && typeof cached.text === "string" && cached.usage) {
      return cached;
    }
  }

  const ai = getClient();
  const result = await callWithRateLimitAndRetry(async () => {
    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...(options.systemInstruction
          ? { systemInstruction: options.systemInstruction }
          : {}),
        ...(options.temperature !== undefined
          ? { temperature: options.temperature }
          : {}),
      },
    });
    const meta = res.usageMetadata;
    const usage: TokenUsage = {
      prompt_tokens: meta?.promptTokenCount ?? 0,
      output_tokens: meta?.candidatesTokenCount ?? 0,
      total_tokens: meta?.totalTokenCount ?? 0,
    };
    return {
      text: res.text ?? "",
      usage,
    };
  }, minDelayMs);

  if (!bypassCache) {
    writeCache(key, result);
  }
  return result;
}

export async function generateText(
  prompt: string,
  options: GenerateOptions = {}
): Promise<string> {
  const res = await generateTextWithUsage(prompt, options);
  return res.text;
}
