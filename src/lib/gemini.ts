import { GoogleGenAI } from "@google/genai";
import { getApiKey } from "./apiKey";

/* ===========================================================================
 * The only file in the app that talks to a model provider.
 *
 * Everything above this line (triage, memo writing, the evaluation lab) speaks
 * `callModel` and `callModelJson`. Swapping Gemini for Azure OpenAI, or for
 * Gemini on Vertex behind a bank's own tenancy, is a change to this file and
 * to src/lib/models.ts — nothing else. That is a claim the About page makes, so
 * it needs to stay true.
 *
 * API shape: the Interactions API.
 *   - No `temperature` / `top_p` / `top_k`. Determinism is written into
 *     `system_instruction` as explicit rules instead.
 *   - `thinking_level`, not `thinking_budget` — nested under `generation_config`,
 *     not top-level. (The installed SDK's own `CreateModelInteraction` type has
 *     no top-level `thinking_level`; it only exists on `GenerationConfig_2`.)
 *   - No `candidate_count`, and never a trailing `role: "model"` turn.
 *   - Multi-turn is server-side via `previous_interaction_id`.
 *   - The text comes back on `interaction.output_text` — snake_case. Verified
 *     against `@google/genai@2.13.0`'s own `.d.ts`: the field is documented
 *     there as "added by the SDK", and camelCase `outputText` does not appear
 *     anywhere in the package. A defensive camelCase fallback is kept below in
 *     case a future SDK version renames it back; it costs nothing and this is
 *     exactly the kind of assumption that should not fail silently twice.
 * =========================================================================== */

export type ThinkingLevel = "minimal" | "medium" | "high";

export interface ModelCall {
  model: string;
  /** The user-facing prompt. */
  input: string;
  /** Role, rules, output contract. */
  systemInstruction: string;
  /** Plain JSON Schema object. Omit for free-text output. */
  schema?: Record<string, unknown>;
  thinkingLevel?: ThinkingLevel;
  /** Server-side conversation continuation. */
  previousInteractionId?: string;
  /** Total attempts including the first. Default 3. */
  retries?: number;
  signal?: AbortSignal;
}

export interface ModelResult {
  text: string;
  interactionId?: string;
  /** Attempts actually made. Surfaced in the UI when a retry was needed. */
  attempts: number;
}

/** Thrown when no key is configured. The UI turns this into the settings panel. */
export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "No Gemini API key configured. Add one via the key dialog, or set VITE_GEMINI_API_KEY in .env.",
    );
    this.name = "MissingApiKeyError";
  }
}

export class ModelCallError extends Error {
  readonly attempts: number;
  readonly retryable: boolean;
  constructor(message: string, attempts: number, retryable: boolean) {
    super(message);
    this.name = "ModelCallError";
    this.attempts = attempts;
    this.retryable = retryable;
  }
}

/* -------------------------------------------------------------------------- */

/**
 * Minimal structural type for the Interactions surface.
 *
 * Written out rather than imported so a patch release of the SDK cannot break
 * `tsc -b`. The request body below is the contract; if the SDK's own types drift,
 * the build still passes and the failure — if any — is a runtime one with a
 * readable message rather than a red build on a reviewer's fresh clone.
 */
interface InteractionsClient {
  interactions: {
    create(body: Record<string, unknown>): Promise<{
      output_text?: string;
      /** Not a real SDK field as of 2.13.0 — kept as a defensive fallback only. */
      outputText?: string;
      id?: string;
    }>;
  };
}

let cached: { key: string; client: InteractionsClient } | null = null;

function client(): InteractionsClient {
  const key = getApiKey();
  if (!key) throw new MissingApiKeyError();
  if (cached?.key === key) return cached.client;
  const instance = new GoogleGenAI({
    apiKey: key,
  }) as unknown as InteractionsClient;
  cached = { key, client: instance };
  return instance;
}

const RETRYABLE = /\b(429|500|502|503|504)\b|rate limit|overloaded|timeout|unavailable|fetch failed|network/i;

function isRetryable(err: unknown): boolean {
  if (err instanceof MissingApiKeyError) return false;
  const message = err instanceof Error ? err.message : String(err);
  return RETRYABLE.test(message);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Single model call with bounded retry on transient failures.
 * Backoff is 700ms, 1.6s — deliberately short: this runs in front of a user
 * watching a progress row, not in a batch job.
 */
export async function callModel(call: ModelCall): Promise<ModelResult> {
  const maxAttempts = Math.max(1, call.retries ?? 3);
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (call.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    try {
      const body: Record<string, unknown> = {
        model: call.model,
        input: call.input,
        system_instruction: call.systemInstruction,
      };
      if (call.schema) {
        body.response_format = {
          type: "text",
          mime_type: "application/json",
          schema: call.schema,
        };
      }
      if (call.thinkingLevel) {
        // Nested under generation_config, not top-level — see the file header.
        body.generation_config = { thinking_level: call.thinkingLevel };
      }
      if (call.previousInteractionId) {
        body.previous_interaction_id = call.previousInteractionId;
      }

      const interaction = await client().interactions.create(body);
      const text = (interaction.output_text ?? interaction.outputText ?? "").trim();
      if (!text) throw new Error("Model returned an empty response");

      return { text, interactionId: interaction.id, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (err instanceof MissingApiKeyError) throw err;
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      if (attempt < maxAttempts && isRetryable(err)) {
        await sleep(attempt === 1 ? 700 : 1600);
        continue;
      }
      break;
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new ModelCallError(message, maxAttempts, isRetryable(lastError));
}

/**
 * Same call, parsed as JSON.
 *
 * The fence-stripping is not optimism about the schema working — it is that a
 * single stray ```json wrapper should not lose an otherwise valid 15-question
 * evaluation run. Validation of the parsed shape is the caller's job.
 */
export async function callModelJson<T>(
  call: ModelCall,
): Promise<{ value: T; attempts: number; interactionId?: string }> {
  const result = await callModel(call);
  const cleaned = stripFences(result.text);
  try {
    return {
      value: JSON.parse(cleaned) as T,
      attempts: result.attempts,
      interactionId: result.interactionId,
    };
  } catch {
    throw new ModelCallError(
      `Model returned text that is not valid JSON: ${cleaned.slice(0, 180)}…`,
      result.attempts,
      false,
    );
  }
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
}

/** Clamp a model-supplied number into an expected range. */
export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Accept only a value the domain knows about; otherwise fall back. */
export function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
