import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { IconInfo } from "./Icons";

/**
 * The ⓘ affordance attached to every model-produced number.
 *
 * Design principle: no model-generated value is ever shown as bare fact. If a
 * number came from an LLM, the user must be one click away from the reasoning
 * that produced it.
 */
export function InfoTip({
  label,
  children,
  align = "left",
}: {
  /** Accessible name, e.g. "Why business value is 4". */
  label: string;
  children: ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-4 w-4 items-center justify-center rounded-full text-ink-subtle",
          "transition-colors hover:bg-navy-tint hover:text-navy",
          open && "bg-navy-tint text-navy",
        )}
      >
        <IconInfo className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <span
          id={panelId}
          role="note"
          className={cn(
            "absolute top-6 z-30 block w-72 rounded-lg border border-line bg-surface p-3",
            "text-xs leading-relaxed text-ink-muted",
            "ring-1 ring-black/[0.03]",
            align === "left" ? "left-0" : "right-0",
          )}
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}
