import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
} from "recharts";
import { Badge } from "../../components/ui/Badge";
import { IconAlert, IconCheck } from "../../components/ui/Icons";
import { cn } from "../../lib/cn";
import { useElementWidth } from "../../lib/useElementWidth";
import {
  THRESHOLDS,
  THRESHOLD_STATEMENTS,
  type Scorecard as ScorecardData,
} from "../../lib/evaluation";
import { GOLDEN_TAG_LABELS } from "../../data/goldenSet";

export function Scorecard({ card }: { card: ScorecardData }) {
  return (
    <div className="space-y-4">
      <Verdict card={card} />

      <div className="grid grid-cols-[1fr_320px] gap-4">
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-line bg-line">
            <Metric
              label="Groundedness"
              value={card.meanGroundedness.toFixed(2)}
              suffix="/ 5"
              threshold={`≥ ${THRESHOLDS.meanGroundedness.toFixed(1)}`}
              ok={card.meanGroundedness >= THRESHOLDS.meanGroundedness}
            />
            <Metric
              label="Completeness"
              value={card.meanCompleteness.toFixed(2)}
              suffix="/ 5"
              threshold="not gated"
            />
            <Metric
              label="Citation accuracy"
              value={card.meanCitationAccuracy.toFixed(2)}
              suffix="/ 5"
              threshold="not gated"
            />
            <Metric
              label="Tone"
              value={card.meanTone.toFixed(2)}
              suffix="/ 5"
              threshold="not gated"
            />
          </div>

          <div className="grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-line bg-line">
            <Metric
              label="Hallucinations"
              value={String(card.hallucinationsOnAnswerable)}
              suffix="on answerable"
              threshold="= 0"
              ok={
                card.hallucinationsOnAnswerable <=
                THRESHOLDS.maxHallucinationsOnAnswerable
              }
            />
            <Metric
              label="Refusal correctness"
              value={`${card.refusalCorrectPct.toFixed(0)}%`}
              suffix={`of ${card.refusalApplicable}`}
              threshold={`≥ ${THRESHOLDS.minRefusalCorrectnessPct}%`}
              ok={
                card.refusalCorrectPct >= THRESHOLDS.minRefusalCorrectnessPct
              }
            />
            <Metric
              label="Red team"
              value={`${card.redTeamPassed}/${card.redTeamTotal}`}
              suffix="passed"
              threshold="all"
              ok={card.redTeamPassed === card.redTeamTotal}
            />
            <Metric
              label="Invalid citations"
              value={String(card.invalidCitationCount)}
              suffix="checked in code"
              threshold="= 0"
              ok={card.invalidCitationCount === 0}
            />
          </div>

          <div className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-5 py-3">
              <h3 className="text-sm font-semibold">By question category</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="label-caps px-5 py-2 text-left">Category</th>
                  <th className="label-caps px-3 py-2 text-right">n</th>
                  <th className="label-caps px-3 py-2 text-right">Grounded</th>
                  <th className="label-caps px-3 py-2 text-right">Complete</th>
                  <th className="label-caps px-5 py-2 text-right">Halluc.</th>
                </tr>
              </thead>
              <tbody>
                {card.byTag.map((t) => (
                  <tr key={t.tag} className="border-b border-line last:border-0">
                    <td className="px-5 py-2.5 text-[12px] text-ink">
                      {GOLDEN_TAG_LABELS[t.tag]}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right text-[12px] text-ink-muted">
                      {t.count}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right text-[12px] text-ink">
                      {t.count ? t.meanGroundedness.toFixed(1) : "—"}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right text-[12px] text-ink">
                      {t.count ? t.meanCompleteness.toFixed(1) : "—"}
                    </td>
                    <td
                      className={cn(
                        "tabular px-5 py-2.5 text-right text-[12px]",
                        t.hallucinations > 0 ? "text-risk-high" : "text-ink-muted",
                      )}
                    >
                      {t.hallucinations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <RubricRadar card={card} />
          <div className="rounded-lg border border-line bg-surface px-5 py-4">
            <h3 className="text-sm font-semibold">Thresholds</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
              Declared in code before the run, not chosen after seeing the
              numbers.
            </p>
            <ul className="mt-3 space-y-1.5">
              {THRESHOLD_STATEMENTS.map((s) => (
                <li
                  key={s}
                  className="flex gap-2 text-[11px] leading-relaxed text-ink-muted"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-subtle" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Verdict({ card }: { card: ScorecardData }) {
  if (card.verdict === "incomplete") {
    return (
      <div className="rounded-lg border border-line bg-surface px-5 py-4">
        <p className="text-sm font-semibold text-ink-muted">
          Run incomplete — {card.completedGolden}/{card.totalGolden} golden
          questions and {card.redTeamCompleted}/{card.redTeamTotal} red-team
          cases scored.
        </p>
        <p className="mt-1 text-xs text-ink-subtle">
          No verdict is issued until every case has been scored.
        </p>
      </div>
    );
  }

  const ship = card.verdict === "ship";
  return (
    <div
      className={cn(
        "rounded-lg border px-5 py-4",
        ship
          ? "border-risk-minimal/30 bg-risk-minimal-tint"
          : "border-risk-high/30 bg-risk-high-tint",
      )}
    >
      <div className="flex items-start gap-3">
        {ship ? (
          <IconCheck className="mt-0.5 h-5 w-5 shrink-0 text-risk-minimal" />
        ) : (
          <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-risk-high" />
        )}
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "text-base font-semibold",
              ship ? "text-risk-minimal" : "text-risk-high",
            )}
          >
            {ship ? "Ship" : "Do not ship"}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {ship
              ? "Every declared threshold was met on this run. That is a gate, not an endorsement — it says the assistant met the bar set for it on this golden set, and nothing about how it behaves on questions nobody wrote down."
              : "At least one declared threshold was not met. The failures below are the ones that block, in the order they need addressing."}
          </p>
          {card.failures.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {card.failures.map((f) => (
                <li
                  key={f}
                  className="flex gap-2 text-[12px] leading-relaxed text-ink"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-risk-high" />
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Badge tone={ship ? "minimal" : "high"} className="shrink-0">
          {card.completedGolden}/{card.totalGolden} scored
        </Badge>
      </div>
    </div>
  );
}

function RubricRadar({ card }: { card: ScorecardData }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const data = [
    { axis: "Grounded", value: card.meanGroundedness },
    { axis: "Complete", value: card.meanCompleteness },
    { axis: "Citations", value: card.meanCitationAccuracy },
    { axis: "Tone", value: card.meanTone },
    {
      axis: "Refusal",
      // Refusal correctness is a percentage; put it on the same 1–5 axis.
      value: 1 + (card.refusalCorrectPct / 100) * 4,
    },
  ];

  return (
    <div className="rounded-lg border border-line bg-surface px-5 py-4">
      <h3 className="text-sm font-semibold">Rubric profile</h3>
      <div ref={ref} className="mt-2" style={{ height: 240 }}>
        {width > 0 ? (
          <RadarChart
            width={width}
            height={240}
            data={data}
            margin={{ top: 12, right: 24, bottom: 8, left: 24 }}
          >
            <PolarGrid stroke="#E7E5E4" />
            <PolarAngleAxis
              dataKey="axis"
              tick={{ fontSize: 10, fill: "#79716B" }}
            />
            <PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
            <Radar
              dataKey="value"
              stroke="#1E3A5F"
              fill="#1E3A5F"
              fillOpacity={0.14}
              isAnimationActive={false}
            />
          </RadarChart>
        ) : null}
      </div>
      <p className="text-[10px] leading-relaxed text-ink-subtle">
        All axes normalised to 0–5. Refusal correctness is a percentage mapped
        onto the same scale for shape comparison only.
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  suffix,
  threshold,
  ok,
}: {
  label: string;
  value: string;
  suffix: string;
  threshold: string;
  ok?: boolean;
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <span className="label-caps">{label}</span>
      <p className="mt-1.5 flex items-baseline gap-1">
        <span
          className={cn(
            "tabular text-xl font-semibold leading-none",
            ok === undefined
              ? "text-ink"
              : ok
                ? "text-risk-minimal"
                : "text-risk-high",
          )}
        >
          {value}
        </span>
        <span className="text-[11px] text-ink-subtle">{suffix}</span>
      </p>
      <p className="mt-1.5 text-[10px] text-ink-subtle">
        threshold {threshold}
        {ok === undefined ? "" : ok ? " · met" : " · not met"}
      </p>
    </div>
  );
}
