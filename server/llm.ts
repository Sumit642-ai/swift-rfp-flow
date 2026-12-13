/**
 * Server-side LLM helper for Rifto (Anthropic SDK).
 *
 * SERVER ONLY. Never import this from anything under src/ — Vite would bundle it
 * into the browser build. The API key is read only from process.env, never from
 * VITE_* variables (those are inlined into client JS).
 *
 * Env vars:
 *   ANTHROPIC_API_KEY  (required) — Anthropic API key
 *   ANTHROPIC_MODEL    (optional) — defaults to "claude-sonnet-5-5"
 *   LLM_CACHE_DIR      (optional) — writable cache dir; see cacheDirs() below
 *   LLM_CACHE_DISABLED (optional) — "true" to bypass the cache entirely
 *
 * Usage:
 *   import { z } from "zod/v4";
 *   const Summary = z.object({ scope: z.string(), risks: z.array(z.string()) });
 *   const out = await generateJson({
 *     tenderId: rfp.id, step: "summary", schema: Summary,
 *     prompt: `Summarise this tender:\n${text}`,
 *   });
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

if (typeof window !== "undefined") {
  throw new Error("server/llm.ts must never be imported in browser code");
}

export const DEFAULT_MODEL = "claude-sonnet-5-5";

export interface LlmErrorDetails {
  tenderId: string;
  step: string;
  attempts: number;
  lastIssue?: string;
  /** Manual mode only: the request awaiting a hand-written answer. */
  pending?: unknown;
}

export class LlmError extends Error {
  readonly details: LlmErrorDetails;
  constructor(message: string, details: LlmErrorDetails) {
    super(message);
    this.name = "LlmError";
    this.details = details;
  }
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set. Add it to Vercel project env vars (or .env.local for local dev).");
  }
  // Explicit apiKey: only the env var is used, never a local `ant` login profile.
  client ??= new Anthropic({ apiKey });
  return client;
}

export function getModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

// ---------------------------------------------------------------------------
// File cache: key = sha256(tenderId + step).
//
// Vercel's filesystem is read-only except /tmp, and /tmp is per-instance and
// wiped on cold start. So we read from two places, in order:
//   1. LLM_CACHE_DIR, or /tmp/rifto-llm-cache on Vercel, or ./.llm-cache locally (read + write)
//   2. ./.llm-cache committed in the repo (read-only "seed" on Vercel)
// Run the demo tenders once locally, commit .llm-cache/, and demo runs on
// Vercel are instant and don't depend on the API being up.
// ---------------------------------------------------------------------------

const SEED_DIR = path.join(process.cwd(), ".llm-cache");

function cacheDirs(): { write: string; read: string[] } {
  const write = process.env.LLM_CACHE_DIR || (process.env.VERCEL ? "/tmp/rifto-llm-cache" : SEED_DIR);
  return { write, read: write === SEED_DIR ? [write] : [write, SEED_DIR] };
}

export function cacheKey(tenderId: string, step: string): string {
  return createHash("sha256").update(`${tenderId}\u0000${step}`).digest("hex");
}

interface CacheEntry {
  tenderId: string;
  step: string;
  model: string;
  createdAt: string;
  data: unknown;
}

async function readCache<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
  for (const dir of cacheDirs().read) {
    try {
      const entry = JSON.parse(await fs.readFile(path.join(dir, `${key}.json`), "utf8")) as CacheEntry;
      // If the schema changed since this entry was written, treat it as a miss.
      const parsed = schema.safeParse(entry.data);
      if (parsed.success) return parsed.data;
    } catch {
      // missing or unreadable — try next dir
    }
  }
  return null;
}

async function writeCache(key: string, entry: CacheEntry): Promise<void> {
  const dir = cacheDirs().write;
  try {
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${key}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(entry, null, 2), "utf8");
    await fs.rename(tmp, file); // atomic, so a crash never leaves half a file
  } catch (err) {
    // A cache write failure must never fail the request.
    console.warn(`[llm] cache write failed (${dir}):`, err);
  }
}

// ---------------------------------------------------------------------------
// generateJson
// ---------------------------------------------------------------------------

export interface GenerateJsonOptions<T> {
  tenderId: string;
  /** Pipeline step, e.g. "summary" | "spec-match" | "pricing" | "compliance" | "proposal". */
  step: string;
  prompt: string;
  schema: z.ZodType<T>;
  system?: string;
  maxTokens?: number;
  /** Skip the cache read (still writes the fresh result). */
  refresh?: boolean;
  /** Thinking depth / spend. Omit for the model default. */
  effort?: "low" | "medium" | "high";
}

const MAX_ATTEMPTS = 2; // 1 try + 1 retry on invalid output

export async function generateJson<T>(opts: GenerateJsonOptions<T>): Promise<T> {
  const { tenderId, step, prompt, schema, system, maxTokens = 16000, refresh = false, effort } = opts;
  const useCache = process.env.LLM_CACHE_DISABLED !== "true";
  const key = cacheKey(tenderId, step);

  if (useCache && !refresh) {
    const hit = await readCache(key, schema);
    if (hit !== null) return hit;
  }

  if (process.env.LLM_PROVIDER === "manual" && process.env.VERCEL_ENV !== "production") {
    // Local seeding mode: a human (or an agent) answers the prompt by hand. The request is saved to
    // .llm-cache/pending/<key>.json; write the answer as <key>.json in .llm-cache and call again.
    const pending = { key, tenderId, step, system: system ?? null, prompt, json_schema: z.toJSONSchema(schema) };
    if (!process.env.VERCEL) {
      const pendingDir = path.join(SEED_DIR, "pending");
      await fs.mkdir(pendingDir, { recursive: true });
      await fs.writeFile(path.join(pendingDir, `${key}.json`), JSON.stringify(pending, null, 2), "utf8");
    }
    throw new LlmError(`Manual mode: answer pending for ${tenderId}/${step} (${key})`, { tenderId, step, attempts: 0, pending });
  }

  const model = getModel();
  const anthropic = getClient();
  let lastIssue = "";
  let attempts = 0;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    attempts = attempt;
    const userContent =
      attempt === 1
        ? prompt
        : `${prompt}\n\nYour previous answer was rejected: ${lastIssue}\nReturn only JSON that matches the schema exactly.`;

    let response;
    try {
      response = await anthropic.beta.messages.parse({
        model,
        max_tokens: maxTokens,
        ...(system ? { system } : {}),
        messages: [{ role: "user", content: userContent }],
        output_config: { format: betaZodOutputFormat(schema), ...(effort ? { effort } : {}) },
        // If a safety classifier declines, the API retries on a fallback model in the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
    } catch (err) {
      // API/network errors (auth, rate limit, 5xx) are already retried by the SDK
      // (maxRetries=2); don't burn our validation retry on them.
      if (err instanceof Anthropic.APIError) {
        throw new LlmError(`Claude API error for ${tenderId}/${step}: ${err.status ?? ""} ${err.message}`, {
          tenderId, step, attempts: attempt,
        });
      }
      // Anything else here is the SDK failing to parse/validate the output.
      lastIssue = err instanceof Error ? err.message : String(err);
      continue;
    }

    if (response.stop_reason === "refusal") {
      lastIssue = `model declined (${response.stop_details?.category ?? "unknown"})`;
      break; // retrying the same prompt won't change a refusal
    }
    if (response.stop_reason === "max_tokens") {
      lastIssue = `output truncated at max_tokens=${maxTokens}`;
      continue;
    }

    // Re-validate ourselves so the contract holds even if parsed_output is null.
    const result = schema.safeParse(response.parsed_output);
    if (result.success) {
      if (useCache) {
        await writeCache(key, { tenderId, step, model: response.model, createdAt: new Date().toISOString(), data: result.data });
      }
      return result.data;
    }
    lastIssue = z.prettifyError(result.error);
  }

  throw new LlmError(
    `LLM returned invalid JSON for tender "${tenderId}", step "${step}" after ${attempts} attempt(s): ${lastIssue}`,
    { tenderId, step, attempts, lastIssue },
  );
}
