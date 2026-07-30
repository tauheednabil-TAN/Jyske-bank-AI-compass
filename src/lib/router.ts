import { useCallback, useSyncExternalStore } from "react";

/**
 * A ~40-line hash router.
 *
 * Four static routes do not justify a routing dependency, and hash routing
 * means the built bundle works from any static host (and inside the AI Studio
 * preview iframe) without server rewrite rules.
 */
export const ROUTES = ["intake", "portfolio", "evaluation", "about"] as const;

export type Route = (typeof ROUTES)[number];

const DEFAULT_ROUTE: Route = "intake";

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  return (ROUTES as readonly string[]).includes(raw)
    ? (raw as Route)
    : DEFAULT_ROUTE;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useRoute(): [Route, (next: Route) => void] {
  const route = useSyncExternalStore(subscribe, parseHash, () => DEFAULT_ROUTE);
  const navigate = useCallback((next: Route) => {
    window.location.hash = `#/${next}`;
  }, []);
  return [route, navigate];
}

/** Imperative navigation for use outside React (e.g. chart click handlers). */
export function navigate(next: Route): void {
  window.location.hash = `#/${next}`;
}
