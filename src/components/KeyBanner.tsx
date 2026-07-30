import { useState } from "react";
import { Button } from "./ui/Button";
import { IconCheck, IconShield } from "./ui/Icons";
import {
  clearApiKey,
  setApiKey,
  useApiKeyStatus,
} from "../lib/apiKey";
import { navigate } from "../lib/router";
import { useT } from "../lib/i18n";

/**
 * The honest banner.
 *
 * This demo calls Gemini directly from the browser so it can be deployed as a
 * static site and run inside AI Studio. That is a real weakness, so the app
 * states it plainly rather than hiding it — and points at the server-side
 * implementation that answers it.
 */
export function KeyBanner() {
  const { hasKey, source } = useApiKeyStatus();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const t = useT();

  return (
    <div className="print-hide border-b border-line bg-navy-tint/60">
      <div className="flex items-center gap-3 px-8 py-2.5">
        <IconShield className="h-4 w-4 shrink-0 text-navy" />
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-navy">
          {t("key.banner")}{" "}
          <button
            type="button"
            onClick={() => navigate("about")}
            className="font-medium underline underline-offset-2 hover:text-navy-dark"
          >
            {t("key.bannerLink")}
          </button>
          .
        </p>

        <span className="flex shrink-0 items-center gap-2">
          {hasKey ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-dark">
              <IconCheck className="h-3.5 w-3.5" />
              {t("key.loaded")}
              <span className="font-normal text-ink-subtle">
                ({source === "env" ? ".env" : "session"})
              </span>
            </span>
          ) : (
            <span className="text-[11px] font-medium text-risk-limited">
              {t("key.missing")}
            </span>
          )}
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            {hasKey ? t("key.change") : t("key.add")}
          </Button>
        </span>
      </div>

      {open ? (
        <KeyDialog
          hasKey={hasKey}
          source={source}
          draft={draft}
          setDraft={setDraft}
          onClose={() => {
            setDraft("");
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function KeyDialog({
  hasKey,
  source,
  draft,
  setDraft,
  onClose,
}: {
  hasKey: boolean;
  source: "env" | "session" | "none";
  draft: string;
  setDraft: (v: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/25 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="key-dialog-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h2 id="key-dialog-title" className="text-sm font-semibold">
            Gemini API key
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
            Stored in <strong className="font-medium">sessionStorage</strong>{" "}
            only — cleared when this tab closes. Never written to localStorage
            and never committed to the repository.
          </p>
        </div>

        <div className="px-5 py-4">
          <label
            htmlFor="key-input"
            className="label-caps mb-1.5 block"
          >
            Paste key
          </label>
          <input
            id="key-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIza…"
            className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 font-mono text-sm placeholder:text-ink-subtle/60"
          />
          <p className="mt-2 text-[11px] leading-relaxed text-ink-subtle">
            Alternatively copy <code className="font-mono">.env.example</code> to{" "}
            <code className="font-mono">.env</code> and set{" "}
            <code className="font-mono">VITE_GEMINI_API_KEY</code> before{" "}
            <code className="font-mono">npm run dev</code>.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
          <div>
            {hasKey && source === "session" ? (
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  clearApiKey();
                  onClose();
                }}
              >
                Clear stored key
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!draft.trim()}
              onClick={() => {
                setApiKey(draft);
                onClose();
              }}
            >
              Save for this session
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
