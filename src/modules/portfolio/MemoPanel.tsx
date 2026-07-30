import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/Button";
import { IconAlert } from "../../components/ui/Icons";
import { MemoDocument } from "./MemoDocument";
import { MissingApiKeyError, ModelCallError } from "../../lib/gemini";
import { generateMemo, type SteeringMemo } from "../../lib/memo";
import type { UseCase } from "../../types/domain";

type State =
  | { kind: "generating" }
  | { kind: "ready"; memo: SteeringMemo }
  | { kind: "error"; message: string };

/**
 * Full-screen memo view.
 *
 * `print-hide` strips the chrome and `print-surface` releases the document from
 * its scroll container, so window.print() produces the memo alone on A4 rather
 * than a screenshot of the application.
 */
export function MemoPanel({
  useCases,
  onClose,
}: {
  useCases: UseCase[];
  onClose: () => void;
}) {
  const [state, setState] = useState<State>({ kind: "generating" });
  const started = useRef(false);

  const run = useCallback(async () => {
    setState({ kind: "generating" });
    try {
      const memo = await generateMemo(useCases);
      setState({ kind: "ready", memo });
    } catch (err) {
      const message =
        err instanceof MissingApiKeyError || err instanceof ModelCallError
          ? err.message
          : err instanceof Error
            ? err.message
            : String(err);
      setState({ kind: "error", message });
    }
  }, [useCases]);

  // Ref guard rather than a bare effect: StrictMode double-invokes effects in
  // development, and a memo is a paid model call, not an idempotent fetch.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="print-hide sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-8 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">Steering committee memo</h2>
          <p className="text-[11px] text-ink-subtle">
            {useCases.length} use cases · prints to one A4 page
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {state.kind === "ready" ? (
            <Button variant="primary" size="sm" onClick={() => window.print()}>
              Print / save as PDF
            </Button>
          ) : null}
          {state.kind === "error" ? (
            <Button variant="secondary" size="sm" onClick={run}>
              Try again
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      <div className="px-8 py-8">
        {state.kind === "generating" ? <MemoSkeleton count={useCases.length} /> : null}

        {state.kind === "error" ? (
          <div className="mx-auto max-w-[820px] rounded-lg border border-risk-high/30 bg-risk-high-tint p-5">
            <div className="flex items-start gap-2.5">
              <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
              <div>
                <h3 className="text-sm font-semibold text-risk-high">
                  The memo could not be generated
                </h3>
                <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-ink-muted">
                  {state.message}
                </pre>
              </div>
            </div>
          </div>
        ) : null}

        {state.kind === "ready" ? (
          <div className="mx-auto max-w-[820px] rounded-lg border border-line print:border-0">
            <MemoDocument memo={state.memo} useCases={useCases} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function MemoSkeleton({ count }: { count: number }) {
  return (
    <div className="mx-auto max-w-[820px] rounded-lg border border-line bg-surface px-10 py-9">
      <div className="animate-pulse space-y-6" aria-hidden="true">
        <div className="space-y-2 border-b border-line pb-4">
          <div className="h-2.5 w-40 rounded bg-line" />
          <div className="h-5 w-3/4 rounded bg-line" />
        </div>
        <div className="space-y-2">
          <div className="h-2.5 w-24 rounded bg-line" />
          <div className="h-3 w-full rounded bg-line" />
          <div className="h-3 w-5/6 rounded bg-line" />
        </div>
        <div className="space-y-2">
          <div className="h-2.5 w-20 rounded bg-line" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-3 w-full rounded bg-line" />
          ))}
        </div>
        <div className="space-y-1.5">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="h-4 w-full rounded bg-line/70" />
          ))}
        </div>
      </div>
      <p className="mt-6 text-[11px] text-ink-subtle" role="status">
        Drafting the memo. The recommendation, rationale and sequencing are
        written by the model; the regulatory table is rendered from the stored
        classifications.
      </p>
    </div>
  );
}
