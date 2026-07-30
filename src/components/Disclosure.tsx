import { useId, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { IconChevron } from "./ui/Icons";

/** Expandable section. Used for reasoning traces and audit trails. */
export function Disclosure({
  title,
  caption,
  children,
  defaultOpen = false,
  tone = "default",
}: {
  title: ReactNode;
  caption?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  tone?: "default" | "quiet";
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <div
      className={cn(
        "rounded-lg border",
        tone === "quiet" ? "border-line bg-canvas" : "border-line bg-surface",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left"
      >
        <IconChevron
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform duration-150",
            open && "rotate-90",
          )}
        />
        <span className="flex-1 text-xs font-medium text-ink">{title}</span>
        {caption ? (
          <span className="text-[11px] text-ink-subtle">{caption}</span>
        ) : null}
      </button>
      {open ? (
        <div id={id} className="border-t border-line px-3.5 py-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}
