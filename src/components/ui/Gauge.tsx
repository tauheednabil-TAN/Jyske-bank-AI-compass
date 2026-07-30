import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { InfoTip } from "./InfoTip";

/**
 * A 1–5 score with its confidence.
 *
 * The confidence is not decoration. It is rendered at the same visual weight as
 * the score itself, and below 70% it turns amber, because a number a model is
 * unsure about should not look like a number it is sure about.
 */
export function Gauge({
  label,
  value,
  confidence,
  tone = "navy",
  reasoning,
  invertScale = false,
}: {
  label: string;
  /** 1–5. */
  value: number;
  /** 0–100. */
  confidence: number;
  tone?: "navy" | "teal";
  reasoning: ReactNode;
  /** True for effort, where 5 is bad rather than good. */
  invertScale?: boolean;
}) {
  const low = confidence < 70;
  const fill = tone === "teal" ? "bg-teal" : "bg-navy";

  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <span className="label-caps">{label}</span>
        <InfoTip label={`Why ${label.toLowerCase()} is ${value} of 5`}>
          {reasoning}
        </InfoTip>
      </div>

      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="tabular text-2xl font-semibold leading-none text-ink">
          {value}
        </span>
        <span className="text-xs text-ink-subtle">/ 5</span>
      </div>

      <div
        className="mt-2 flex gap-1"
        role="img"
        aria-label={`${label}: ${value} out of 5${invertScale ? " (5 is hardest)" : ""}`}
      >
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              step <= value ? fill : "bg-line",
            )}
          />
        ))}
      </div>

      <p className="mt-2 text-[11px] leading-snug">
        <span className={cn("tabular font-medium", low ? "text-risk-limited" : "text-ink-muted")}>
          {confidence}% confidence
        </span>
        {low ? (
          <span className="text-risk-limited"> · below the 70% review threshold</span>
        ) : null}
      </p>
    </div>
  );
}
