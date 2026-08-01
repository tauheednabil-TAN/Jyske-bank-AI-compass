import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearApiKey, getApiKey, getKeySource, setApiKey } from "./apiKey";
import { callModel } from "./gemini";
import { MODEL_REASONING } from "./models";

/**
 * Direct unit coverage for the key-precedence logic in apiKey.ts, plus one
 * live smoke test that isolates "is the raw Gemini connection broken" from the
 * domain-specific assertions in triage.live.test.ts. If this test fails but a
 * triage test does not, the problem is plumbing, not a prompt.
 *
 * vitest's `environment: "node"` (vite.config.ts) has no sessionStorage, so it
 * is shimmed here — this exercises the same try/catch path apiKey.ts already
 * has for private-mode browsers where sessionStorage throws on access.
 */
if (typeof globalThis.sessionStorage === "undefined") {
  const store = new Map<string, string>();
  globalThis.sessionStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
    length: 0,
    key: () => null,
  } as unknown as Storage;
}

describe("apiKey", () => {
  const originalProcessKey = process.env.GEMINI_API_KEY;

  beforeEach(() => clearApiKey());

  afterEach(() => {
    clearApiKey();
    if (originalProcessKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalProcessKey;
  });

  it("stores and retrieves a session key, and it wins over any env key", () => {
    process.env.GEMINI_API_KEY = "env-key-should-lose";
    setApiKey("session-key-should-win");
    expect(getApiKey()).toBe("session-key-should-win");
    expect(getKeySource()).toBe("session");
  });

  it("clears a session key back down to whatever env key remains", () => {
    setApiKey("temp-key");
    expect(getApiKey()).toBe("temp-key");
    clearApiKey();
    expect(getApiKey()).not.toBe("temp-key");
    expect(getKeySource()).not.toBe("session");
  });

  it("falls back to process.env.GEMINI_API_KEY when no session or VITE_ key is set", () => {
    // This only isolates the process.env branch when the dev running the suite
    // has not set VITE_GEMINI_API_KEY themselves — see envKey() for why VITE_
    // wins when both are present: it is the name a developer running `npm run
    // dev` actually controls.
    if (import.meta.env.VITE_GEMINI_API_KEY) return;

    process.env.GEMINI_API_KEY = "process-env-key";
    expect(getApiKey()).toBe("process-env-key");
    expect(getKeySource()).toBe("env");
  });

  it("reports 'none' when nothing is configured anywhere", () => {
    delete process.env.GEMINI_API_KEY;
    if (import.meta.env.VITE_GEMINI_API_KEY) return;

    expect(getKeySource()).toBe("none");
    expect(getApiKey()).toBe("");
  });
});

/**
 * Live connectivity smoke test. Skipped unless a key is configured anywhere
 * getApiKey() looks, so `npm test` stays green and offline on a fresh clone —
 * same convention as triage.live.test.ts.
 */
const liveKey = getApiKey();

describe.skipIf(!liveKey)("live Gemini connectivity", () => {
  it(
    "gets a non-empty response from the model",
    { timeout: 30_000 },
    async () => {
      const res = await callModel({
        model: MODEL_REASONING,
        input: "Reply with exactly: API key is working.",
        systemInstruction:
          "You are a connectivity smoke test. Follow the instruction exactly.",
      });

      expect(res.text.length).toBeGreaterThan(0);
      expect(res.attempts).toBeGreaterThanOrEqual(1);
    },
  );
});
