import { cn } from "../../lib/cn";
import { TIER_LABELS, type AiActTier } from "../../types/domain";
import { tierTimingLabel } from "../../lib/aiact";

const TIER_STYLE: Record<AiActTier, string> = {
  minimal: "bg-risk-minimal-tint text-risk-minimal border-risk-minimal/25",
  limited: "bg-risk-limited-tint text-risk-limited border-risk-limited/30",
  high: "bg-risk-high-tint text-risk-high border-risk-high/30",
  prohibited:
    "bg-risk-prohibited-tint text-risk-prohibited border-risk-prohibited/35",
};

export const TIER_DOT: Record<AiActTier, string> = {
  minimal: "#0F766E",
  limited: "#CA8A04",
  high: "#DC2626",
  prohibited: "#7F1D1D",
};

/**
 * The tier badge always carries the date the obligations bind from.
 *
 * That is the detail that separates a classification calibrated to the current
 * regulatory calendar from one carrying a stale 2 August 2026 assumption for
 * Annex III — so it belongs on the badge, not buried in a tooltip.
 */
export function RiskBadge({
  tier,
  appliesFromLabel,
  size = "md",
  showTiming = true,
  className,
}: {
  tier: AiActTier;
  appliesFromLabel: string;
  size?: "sm" | "md";
  showTiming?: boolean;
  className?: string;
}) {
  const timing = tierTimingLabel({ tier, appliesFromLabel });

  return (
    <span className={cn("inline-flex flex-col gap-1", className)}>
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1.5 rounded-md border font-semibold",
          TIER_STYLE[tier],
          size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        )}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: TIER_DOT[tier] }}
          aria-hidden="true"
        />
        {TIER_LABELS[tier]}
      </span>
      {showTiming ? (
        <span className="text-[11px] leading-snug text-ink-subtle">{timing}</span>
      ) : null}
    </span>
  );
}
