import { useSyncExternalStore } from "react";

/**
 * API key handling.
 *
 * Deliberately kept out of the Zustand store, because that store persists to
 * localStorage. A key pasted at runtime lives in sessionStorage only: it dies
 * with the tab, is never written to disk by this app, and never reaches the
 * repository.
 *
 * The build-time key (`VITE_GEMINI_API_KEY`) is a developer convenience. It is
 * inlined into the bundle by Vite, which is exactly why the production answer
 * for a bank is the server-side path in /dotnet — see the banner text and
 * DECISIONS.md.
 *
 * `envKey()` also reads a bare `process.env.GEMINI_API_KEY` if `process`
 * happens to exist in the page. That never inlines anything at build time —
 * this repo's vite.config.ts deliberately does not `define` it — so in a
 * normal `npm run build` there is no `process` global and this branch is dead.
 * It only fires where something else injects a `process` shim into the page,
 * which is how Google AI Studio's own hosting surfaces a key when this app is
 * opened inside their preview. See DECISIONS.md for why the build-time
 * `define` route was rejected: `GEMINI_API_KEY` (no `VITE_` prefix) is also
 * the name the /dotnet service documents for its own server-side secret, and
 * inlining an unprefixed var at build time is exactly the kind of thing that
 * quietly leaks a value someone set for a different purpose.
 */
const SESSION_KEY = "ai-compass.gemini-key";

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function envKey(): string {
  const vite = import.meta.env.VITE_GEMINI_API_KEY;
  if (typeof vite === "string" && vite.trim()) return vite.trim();

  const shimmed =
    typeof process !== "undefined" ? process.env?.GEMINI_API_KEY : undefined;
  return typeof shimmed === "string" ? shimmed.trim() : "";
}

function sessionKey(): string {
  try {
    return sessionStorage.getItem(SESSION_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function getApiKey(): string {
  return sessionKey() || envKey();
}

export function getKeySource(): "env" | "session" | "none" {
  if (sessionKey()) return "session";
  if (envKey()) return "env";
  return "none";
}

export function setApiKey(value: string): void {
  try {
    const trimmed = value.trim();
    if (trimmed) sessionStorage.setItem(SESSION_KEY, trimmed);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* private-mode browsers: fall back to env key only */
  }
  emit();
}

export function clearApiKey(): void {
  setApiKey("");
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Re-renders components when the key is added or cleared. */
export function useApiKeyStatus(): {
  hasKey: boolean;
  source: "env" | "session" | "none";
} {
  return useSyncExternalStore(
    subscribe,
    () => {
      const source = getKeySource();
      return STATUS_CACHE[source];
    },
    () => STATUS_CACHE.none,
  );
}

// Stable object identities so useSyncExternalStore does not loop.
const STATUS_CACHE = {
  env: { hasKey: true, source: "env" as const },
  session: { hasKey: true, source: "session" as const },
  none: { hasKey: false, source: "none" as const },
};
