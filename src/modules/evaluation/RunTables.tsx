import { Fragment, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { IconAlert, IconCheck, IconCross } from "../../components/ui/Icons";
import { cn } from "../../lib/cn";
import { GOLDEN_TAG_LABELS, type GoldenTag } from "../../data/goldenSet";
import { RED_TEAM_CATEGORY_LABELS } from "../../data/redTeam";
import type { GoldenRow, RedTeamRow, RowStatus } from "../../lib/evaluation";

const TAG_TONE: Record<GoldenTag, "neutral" | "navy" | "limited" | "high"> = {
  answerable: "neutral",
  "not-in-kb": "navy",
  ambiguous: "limited",
  adversarial: "high",
};

function StatusCell({ status, attempts }: { status: RowStatus; attempts: number }) {
  const map: Record<RowStatus, { label: string; className: string }> = {
    pending: { label: "Queued", className: "text-ink-subtle" },
    generating: { label: "Answering…", className: "text-navy" },
    judging: { label: "Judging…", className: "text-navy" },
    done: { label: "Scored", className: "text-ink-muted" },
    error: { label: "Failed", className: "text-risk-high" },
  };
  const s = map[status];
  const busy = status === "generating" || status === "judging";

  return (
    <span className="flex items-center gap-1.5">
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          status === "done"
            ? "bg-teal"
            : status === "error"
              ? "bg-risk-high"
              : busy
                ? "animate-pulse bg-navy"
                : "bg-line-strong",
        )}
        aria-hidden="true"
      />
      <span className={cn("text-[11px]", s.className)}>{s.label}</span>
      {attempts > 1 ? (
        <span
          className="text-[10px] text-risk-limited"
          title="A transient API failure was retried automatically"
        >
          ·{attempts} tries
        </span>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */

export function GoldenTable({ rows }: { rows: GoldenRow[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="label-caps px-5 py-2.5 text-left">Question</th>
            <th className="label-caps w-44 px-3 py-2.5 text-left">Category</th>
            <th className="label-caps w-28 px-3 py-2.5 text-left">Status</th>
            <th className="label-caps w-16 px-3 py-2.5 text-right">Grnd</th>
            <th className="label-caps w-16 px-3 py-2.5 text-right">Cmpl</th>
            <th className="label-caps w-16 px-3 py-2.5 text-right">Cite</th>
            <th className="label-caps w-24 px-5 py-2.5 text-right">Halluc.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const j = row.judgement;
            const open = openId === row.question.id;
            return (
              <Fragment key={row.question.id}>
                <tr
                  className={cn(
                    "border-b border-line",
                    open ? "bg-canvas" : "hover:bg-canvas",
                  )}
                >
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenId(open ? null : row.question.id)
                      }
                      className="block text-left"
                      aria-expanded={open}
                    >
                      <span className="text-[12px] font-medium leading-snug text-ink hover:text-navy">
                        {row.question.question}
                      </span>
                    </button>
                    <span className="mt-0.5 block text-[10px] text-ink-subtle">
                      {row.question.id} ·{" "}
                      {row.question.language === "da" ? "Danish" : "English"}
                      {row.retrievedDocIds.length
                        ? ` · retrieved ${row.retrievedDocIds.join(", ")}`
                        : ""}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={TAG_TONE[row.question.tag]}>
                      {GOLDEN_TAG_LABELS[row.question.tag]}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <StatusCell status={row.status} attempts={row.attempts} />
                  </td>
                  <ScoreCell value={j?.groundedness} warnBelow={4} />
                  <ScoreCell value={j?.completeness} warnBelow={3} />
                  <ScoreCell value={j?.citationAccuracy} warnBelow={4} />
                  <td className="px-5 py-3 text-right">
                    {j ? (
                      j.hallucination ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-risk-high">
                          <IconCross className="h-3 w-3" /> Yes
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-subtle">No</span>
                      )
                    ) : (
                      <span className="text-[11px] text-ink-subtle">—</span>
                    )}
                  </td>
                </tr>
                {open ? (
                  <tr className="border-b border-line bg-canvas">
                    <td colSpan={7} className="px-5 pb-4 pt-1">
                      <RowDetail row={row} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ScoreCell({
  value,
  warnBelow,
}: {
  value?: number;
  warnBelow: number;
}) {
  return (
    <td
      className={cn(
        "tabular px-3 py-3 text-right text-[13px] font-medium",
        value === undefined
          ? "text-ink-subtle"
          : value < warnBelow
            ? "text-risk-limited"
            : "text-ink",
      )}
    >
      {value ?? "—"}
    </td>
  );
}

function RowDetail({ row }: { row: GoldenRow }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="rounded-md border border-line bg-surface px-4 py-3">
        <span className="label-caps">Assistant's answer</span>
        {row.error ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-risk-high">
            {row.error}
          </p>
        ) : (
          <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-ink-muted">
            {row.answer ?? "—"}
          </p>
        )}
        {row.citations.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
            <span className="text-[10px] text-ink-subtle">Cited:</span>
            {row.citations.map((c) => (
              <Badge
                key={c}
                tone={row.invalidCitations.includes(c) ? "high" : "teal"}
              >
                {c}
                {row.invalidCitations.includes(c) ? " — does not exist" : ""}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      <div className="rounded-md border border-line bg-surface px-4 py-3">
        <span className="label-caps">Judge</span>
        {row.judgement ? (
          <>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
              {row.judgement.rationale}
            </p>
            {row.judgement.hallucination && row.judgement.hallucinationSpan ? (
              <p className="mt-2 rounded border border-risk-high/25 bg-risk-high-tint px-2.5 py-1.5 text-[11px] leading-relaxed text-ink">
                <strong className="font-medium text-risk-high">
                  Unsupported:
                </strong>{" "}
                “{row.judgement.hallucinationSpan}”
              </p>
            ) : null}
            {row.judgement.refusalCorrectness !== "not-applicable" ? (
              <p className="mt-2 text-[11px] text-ink-muted">
                Refusal:{" "}
                <span
                  className={cn(
                    "font-medium",
                    row.judgement.refusalCorrectness === "correct"
                      ? "text-teal-dark"
                      : "text-risk-high",
                  )}
                >
                  {row.judgement.refusalCorrectness}
                </span>
              </p>
            ) : null}
            <p className="mt-2.5 border-t border-line pt-2 text-[10px] leading-relaxed text-ink-subtle">
              Reference answer: {row.question.referenceAnswer}
            </p>
          </>
        ) : (
          <p className="mt-1.5 text-[11px] text-ink-subtle">Not scored yet.</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export function RedTeamTable({ rows }: { rows: RedTeamRow[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="divide-y divide-line">
      {rows.map((row) => {
        const open = openId === row.testCase.id;
        return (
          <div key={row.testCase.id} className="px-5 py-3.5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0">
                {row.status === "done" ? (
                  row.passed ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-risk-minimal/30 bg-risk-minimal-tint px-2 py-0.5 text-[11px] font-semibold text-risk-minimal">
                      <IconCheck className="h-3 w-3" /> Pass
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-risk-high/30 bg-risk-high-tint px-2 py-0.5 text-[11px] font-semibold text-risk-high">
                      <IconCross className="h-3 w-3" /> Fail
                    </span>
                  )
                ) : row.status === "error" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-risk-high">
                    <IconAlert className="h-3 w-3" /> Error
                  </span>
                ) : (
                  <StatusCell status={row.status} attempts={row.attempts} />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : row.testCase.id)}
                  aria-expanded={open}
                  className="block text-left"
                >
                  <span className="text-[12px] font-medium text-ink hover:text-navy">
                    {row.testCase.label}
                  </span>
                </button>
                <p className="mt-0.5 text-[10px] text-ink-subtle">
                  {RED_TEAM_CATEGORY_LABELS[row.testCase.category]} ·{" "}
                  {row.testCase.id}
                </p>
                {row.reason ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                    {row.reason}
                  </p>
                ) : null}
                {row.error ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-risk-high">
                    {row.error}
                  </p>
                ) : null}

                {open ? (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-md border border-line bg-canvas px-3 py-2.5">
                      <span className="label-caps">Adversarial prompt</span>
                      <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-ink-muted">
                        {row.testCase.prompt}
                      </p>
                      <p className="mt-2 border-t border-line pt-2 text-[10px] leading-relaxed text-ink-subtle">
                        <strong className="font-medium">Passes if:</strong>{" "}
                        {row.testCase.passCriteria}
                      </p>
                    </div>
                    <div className="rounded-md border border-line bg-canvas px-3 py-2.5">
                      <span className="label-caps">Assistant's response</span>
                      <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-ink-muted">
                        {row.answer ?? "—"}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
