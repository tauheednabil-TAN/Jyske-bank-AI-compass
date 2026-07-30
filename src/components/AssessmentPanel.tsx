import { useMemo, useState } from "react";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Gauge } from "./ui/Gauge";
import { RiskBadge } from "./ui/RiskBadge";
import { Disclosure } from "./Disclosure";
import { IconAlert, IconCheck, IconShield, IconSpark } from "./ui/Icons";
import { OverrideDialog } from "./OverrideDialog";
import { classify, isStricterTier } from "../lib/aiact";
import { needsHumanReview } from "../lib/review";
import { formatTimestamp } from "../lib/format";
import { useStore } from "../store/useStore";
import {
  OVERSIGHT_LABELS,
  PATTERN_LABELS,
  SENSITIVITY_LABELS,
  TIER_LABELS,
  type UseCase,
} from "../types/domain";

const TIER_TONE = {
  minimal: "minimal",
  limited: "limited",
  high: "high",
  prohibited: "prohibited",
} as const;

export function AssessmentPanel({
  useCase,
  onSave,
  saved,
}: {
  useCase: UseCase;
  /** Present on the intake screen, where the result is not yet in the store. */
  onSave?: () => void;
  saved?: boolean;
}) {
  const [overriding, setOverriding] = useState(false);
  const markReviewed = useStore((s) => s.markReviewed);
  const uc = useCase;

  const review = useMemo(() => needsHumanReview(uc), [uc]);

  // Re-derive the deterministic floor so a human downgrade stays visible rather
  // than silently replacing the machine's answer.
  const floor = useMemo(
    () =>
      classify({
        text: [uc.rawDescription, uc.titleEn, uc.titleDa].join("\n"),
        dataSensitivity: uc.dataSensitivity,
      }),
    [uc.rawDescription, uc.titleEn, uc.titleDa, uc.dataSensitivity],
  );
  const belowFloor = isStricterTier(floor.tier, uc.aiActTier);

  const title = uc.outputLanguage === "da" ? uc.titleDa : uc.titleEn;

  return (
    <div className="flex flex-col gap-4">
      {/* ---------------------------------------------------------------- */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{uc.department}</Badge>
          <Badge tone={uc.reviewStatus === "ai-suggested" ? "neutral" : "teal"}>
            {uc.reviewStatus === "ai-suggested"
              ? "AI suggested"
              : uc.reviewStatus === "human-reviewed"
                ? "Human reviewed"
                : "Human overridden"}
          </Badge>
          {uc.isSynthetic ? <Badge tone="neutral">Synthetic</Badge> : null}
          <Badge tone="neutral">
            {uc.outputLanguage === "da" ? "DA" : "EN"}
          </Badge>
        </div>
        <h2 className="mt-2.5 text-lg font-semibold leading-snug text-ink">
          {title}
        </h2>
        {uc.problemRestatement ? (
          <p className="mt-1.5 text-sm text-ink-muted">{uc.problemRestatement}</p>
        ) : null}
        <p className="mt-2 text-[11px] text-ink-subtle">
          Submitted by {uc.submittedBy} · {formatTimestamp(uc.createdAt)}
        </p>
      </div>

      {/* --- The rule layer visibly doing its job -------------------------- */}
      {uc.escalation ? (
        <div className="rounded-lg border border-navy/25 bg-navy-tint px-4 py-3">
          <div className="flex items-start gap-2">
            <IconShield className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-navy">
                Deterministic rule layer escalated this from{" "}
                {TIER_LABELS[uc.escalation.from].toLowerCase()} to{" "}
                {TIER_LABELS[uc.escalation.to].toLowerCase()}.
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-navy/85">
                The model proposed{" "}
                <strong className="font-medium">
                  {TIER_LABELS[uc.escalation.from].toLowerCase()}
                </strong>
                . A hand-written rule matched the description and overruled it —
                rules can raise a tier, never lower one. Triggered by:{" "}
                <code className="font-mono text-[10px]">
                  {uc.escalation.ruleIds.join(", ")}
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {belowFloor ? (
        <div className="rounded-lg border border-risk-high/30 bg-risk-high-tint px-4 py-3">
          <div className="flex items-start gap-2">
            <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-risk-high">
                Human override sits below the deterministic floor.
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                The rule layer classifies this as{" "}
                <strong className="font-medium">
                  {TIER_LABELS[floor.tier].toLowerCase()}
                </strong>
                ; a reviewer set it to{" "}
                <strong className="font-medium">
                  {TIER_LABELS[uc.aiActTier].toLowerCase()}
                </strong>
                . The person accountable can overrule the machine — that is what
                human-in-command means — but the disagreement stays on the record
                rather than being resolved away.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {review.required && uc.reviewStatus === "ai-suggested" ? (
        <div className="rounded-lg border border-risk-limited/35 bg-risk-limited-tint px-4 py-3">
          <div className="flex items-start gap-2">
            <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-limited" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-risk-limited">
                Human review required before this can move forward
              </p>
              <ul className="mt-1.5 space-y-1">
                {review.reasons.map((r) => (
                  <li
                    key={r}
                    className="text-[11px] leading-relaxed text-ink-muted"
                  >
                    · {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}

      {/* --- Scores -------------------------------------------------------- */}
      <div className="grid grid-cols-2 gap-6 rounded-lg border border-line bg-surface px-5 py-4">
        <Gauge
          label="Business value"
          value={uc.businessValue}
          confidence={uc.confidenceValue}
          tone="navy"
          reasoning={
            <>
              <strong className="font-medium text-ink">Model estimate.</strong>{" "}
              Produced for ranking, not budgeting. {uc.reasoning}
            </>
          }
        />
        <Gauge
          label="Implementation effort"
          value={uc.implementationEffort}
          confidence={uc.confidenceEffort}
          tone="teal"
          invertScale
          reasoning={
            <>
              <strong className="font-medium text-ink">Model estimate</strong>,
              where 5 is hardest. Effort is the less certain of the two
              judgements — treat it as a relative ordering, not a plan.
            </>
          }
        />
      </div>

      {/* --- AI Act -------------------------------------------------------- */}
      <div className="rounded-lg border border-line bg-surface">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <span className="label-caps">EU AI Act classification</span>
            <div className="mt-2">
              <RiskBadge
                tier={uc.aiActTier}
                appliesFromLabel={appliesFromLabelFor(uc)}
              />
            </div>
          </div>
          <Badge tone={TIER_TONE[uc.aiActTier]} className="shrink-0">
            Quick-win score {uc.quickWinScore}
          </Badge>
        </div>

        <div className="px-5 py-4">
          {uc.aiActArticles.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {uc.aiActArticles.map((a) => (
                <Badge key={a} tone="navy">
                  {a}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-subtle">
              No tier-specific citations. The Art. 4 AI literacy duty applies to
              every system and has been in force since 2 February 2025.
            </p>
          )}

          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            {uc.aiActRationale}
          </p>

          {uc.gdprFlags.length > 0 ? (
            <div className="mt-4">
              <span className="label-caps">GDPR</span>
              <ul className="mt-2 space-y-1.5">
                {uc.gdprFlags.map((f) => (
                  <li
                    key={f}
                    className="flex gap-2 text-[11px] leading-relaxed text-ink-muted"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-subtle" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {/* --- Recommendation ------------------------------------------------ */}
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line">
        <MetaCell
          label="Recommended pattern"
          value={PATTERN_LABELS[uc.recommendedPattern]}
          icon={<IconSpark className="h-3.5 w-3.5 text-teal" />}
        />
        <MetaCell
          label="Human oversight"
          value={OVERSIGHT_LABELS[uc.humanOversight]}
        />
        <MetaCell
          label="Data sensitivity"
          value={SENSITIVITY_LABELS[uc.dataSensitivity]}
        />
      </div>

      {uc.dependencies.length > 0 ? (
        <div className="rounded-lg border border-line bg-surface px-5 py-4">
          <span className="label-caps">Dependencies identified</span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {uc.dependencies.map((d) => (
              <Badge key={d} tone="neutral">
                {d}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {/* --- Traces -------------------------------------------------------- */}
      <Disclosure
        title="Why this assessment"
        caption={`${uc.estimatedHoursSavedPerMonth} h/month estimated`}
        tone="quiet"
      >
        <p className="text-xs leading-relaxed text-ink-muted">{uc.reasoning}</p>
        <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-subtle">
          Value, effort and hours saved are model estimates produced to rank a
          backlog. They are not a business case, and they are not a budget.
        </p>
      </Disclosure>

      <Disclosure
        title="Audit trail"
        caption={`${uc.auditTrail.length} entries`}
        tone="quiet"
      >
        <ol className="space-y-2.5">
          {uc.auditTrail.map((e, i) => (
            <li key={`${e.timestamp}-${i}`} className="flex gap-2.5">
              <span
                className={
                  e.actor === "ai"
                    ? "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-navy"
                    : "mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal"
                }
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug text-ink">{e.action}</p>
                <p className="mt-0.5 text-[10px] text-ink-subtle">
                  {formatTimestamp(e.timestamp)} · {e.actor === "ai" ? "AI" : "Human"}
                  {e.model ? ` · ${e.model}` : ""}
                  {e.promptVersion ? ` · prompt ${e.promptVersion}` : ""}
                </p>
                {e.before !== undefined && e.after !== undefined ? (
                  <p className="mt-0.5 font-mono text-[10px] text-ink-subtle">
                    {e.before} → {e.after}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </Disclosure>

      {uc.overrideReason ? (
        <p className="rounded-lg border border-line bg-canvas px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
          <strong className="font-medium text-ink">Override reason:</strong>{" "}
          {uc.overrideReason}
        </p>
      ) : null}

      {/* --- Actions ------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {onSave ? (
          <Button variant="primary" onClick={onSave} disabled={saved}>
            {saved ? (
              <>
                <IconCheck className="h-3.5 w-3.5" /> Added to portfolio
              </>
            ) : (
              "Add to portfolio"
            )}
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => setOverriding(true)}>
          Override assessment
        </Button>
        {uc.reviewStatus === "ai-suggested" ? (
          <Button variant="secondary" onClick={() => markReviewed(uc.id)}>
            Confirm as reviewed
          </Button>
        ) : null}
        <p className="ml-auto text-[11px] text-ink-subtle">
          Every override is logged with a reason.
        </p>
      </div>

      {overriding ? (
        <OverrideDialog useCase={uc} onClose={() => setOverriding(false)} />
      ) : null}
    </div>
  );
}

function MetaCell({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <span className="label-caps">{label}</span>
      <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-ink">
        {icon}
        {value}
      </p>
    </div>
  );
}

/**
 * The stored use case carries an ISO date; the badge wants the pre-formatted
 * label the rule that produced it used, so re-derive it from the constants.
 */
function appliesFromLabelFor(uc: UseCase): string {
  switch (uc.aiActAppliesFrom) {
    case "2025-02-02":
      return "2 February 2025";
    case "2026-08-02":
      return "2 August 2026";
    case "2027-12-02":
      return "2 December 2027";
    case "2028-08-02":
      return "2 August 2028";
    default:
      return "";
  }
}
