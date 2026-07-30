import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type Tone =
  | "neutral"
  | "navy"
  | "teal"
  | "minimal"
  | "limited"
  | "high"
  | "prohibited";

const TONES: Record<Tone, string> = {
  neutral: "bg-canvas text-ink-muted border-line-strong",
  navy: "bg-navy-tint text-navy border-navy/20",
  teal: "bg-teal-tint text-teal-dark border-teal/25",
  minimal: "bg-risk-minimal-tint text-risk-minimal border-risk-minimal/25",
  limited: "bg-risk-limited-tint text-risk-limited border-risk-limited/30",
  high: "bg-risk-high-tint text-risk-high border-risk-high/30",
  prohibited:
    "bg-risk-prohibited-tint text-risk-prohibited border-risk-prohibited/30",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5",
        "text-[11px] font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
