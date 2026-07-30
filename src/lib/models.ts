/**
 * Model selection is centralised here so that swapping provider or model is a
 * one-file change. See DECISIONS.md for why each model is used where it is.
 */

/** Triage, memo writing and LLM-as-judge scoring. Reasoning quality matters. */
export const MODEL_REASONING = "gemini-3.6-flash";

/** Bulk evaluation passes and classification. Latency and cost matter. */
export const MODEL_FAST = "gemini-3.5-flash-lite";

/**
 * Every prompt in this application is versioned. The version is stamped into
 * each audit entry so an evaluation result can always be traced back to the
 * exact prompt that produced it — without that, an eval regression suite tells
 * you a score moved but never why.
 */
export const PROMPT_VERSION = "v1.0.0";
