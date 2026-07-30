import { useMemo, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { TIER_DOT } from "../../components/ui/RiskBadge";
import { cn } from "../../lib/cn";
import { formatIsoDate } from "../../lib/format";
import { needsHumanReview } from "../../lib/review";
import { TIER_LABELS, type AiActTier, type UseCase } from "../../types/domain";

export type SortKey =
  | "title"
  | "department"
  | "businessValue"
  | "implementationEffort"
  | "aiActTier"
  | "quickWinScore"
  | "createdAt";

const TIER_RANK: Record<AiActTier, number> = {
  minimal: 0,
  limited: 1,
  high: 2,
  prohibited: 3,
};

const COLUMNS: {
  key: SortKey | null;
  label: string;
  align?: "right";
  width?: string;
}[] = [
  { key: "title", label: "Use case" },
  { key: "department", label: "Department", width: "w-40" },
  { key: "businessValue", label: "Value", align: "right", width: "w-16" },
  { key: "implementationEffort", label: "Effort", align: "right", width: "w-16" },
  { key: "aiActTier", label: "AI Act tier", width: "w-52" },
  { key: null, label: "Status", width: "w-36" },
  { key: "quickWinScore", label: "Score", align: "right", width: "w-16" },
];

export function PortfolioTable({
  useCases,
  selection,
  onToggleSelect,
  onOpen,
}: {
  useCases: UseCase[];
  selection: string[];
  onToggleSelect: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "quickWinScore",
    dir: "desc",
  });

  const rows = useMemo(() => {
    const sorted = [...useCases];
    sorted.sort((a, b) => {
      const dir = sort.dir === "asc" ? 1 : -1;
      switch (sort.key) {
        case "title":
          return a.titleEn.localeCompare(b.titleEn) * dir;
        case "department":
          return a.department.localeCompare(b.department) * dir;
        case "aiActTier":
          return (TIER_RANK[a.aiActTier] - TIER_RANK[b.aiActTier]) * dir;
        case "createdAt":
          return a.createdAt.localeCompare(b.createdAt) * dir;
        default:
          return (a[sort.key] - b[sort.key]) * dir;
      }
    });
    return sorted;
  }, [useCases, sort]);

  function toggleSort(key: SortKey) {
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "title" || key === "department" ? "asc" : "desc" },
    );
  }

  if (rows.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="text-sm text-ink-muted">
          No use cases match the current filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] border-collapse text-sm">
        <caption className="sr-only">
          Assessed AI use cases, sortable by column
        </caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="w-10 px-3 py-2.5">
              <span className="sr-only">Select for memo</span>
            </th>
            {COLUMNS.map((col) => (
              <th
                key={col.label}
                scope="col"
                aria-sort={
                  col.key && sort.key === col.key
                    ? sort.dir === "asc"
                      ? "ascending"
                      : "descending"
                    : undefined
                }
                className={cn(
                  "px-3 py-2.5 text-left",
                  col.width,
                  col.align === "right" && "text-right",
                )}
              >
                {col.key ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key as SortKey)}
                    className={cn(
                      "label-caps inline-flex items-center gap-1 hover:text-ink",
                      sort.key === col.key && "text-navy",
                    )}
                  >
                    {col.label}
                    {sort.key === col.key ? (
                      <span aria-hidden="true">
                        {sort.dir === "asc" ? "↑" : "↓"}
                      </span>
                    ) : null}
                  </button>
                ) : (
                  <span className="label-caps">{col.label}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((uc) => {
            const review = needsHumanReview(uc);
            const selected = selection.includes(uc.id);
            return (
              <tr
                key={uc.id}
                className={cn(
                  "border-b border-line transition-colors last:border-0",
                  selected ? "bg-navy-tint/50" : "hover:bg-canvas",
                )}
              >
                <td className="px-3 py-3 align-top">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSelect(uc.id)}
                    aria-label={`Include ${uc.titleEn} in the memo`}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#1E3A5F]"
                  />
                </td>

                <td className="px-3 py-3 align-top">
                  <button
                    type="button"
                    onClick={() => onOpen(uc.id)}
                    className="block text-left"
                  >
                    <span className="text-[13px] font-medium leading-snug text-ink hover:text-navy hover:underline">
                      {uc.titleEn}
                    </span>
                  </button>
                  <span className="mt-0.5 block text-[11px] text-ink-subtle">
                    {uc.submittedBy} · {formatIsoDate(uc.createdAt)}
                    {uc.escalation ? (
                      <span className="text-navy"> · rule layer escalated</span>
                    ) : null}
                  </span>
                </td>

                <td className="px-3 py-3 align-top text-[12px] text-ink-muted">
                  {uc.department}
                </td>

                <td className="px-3 py-3 text-right align-top">
                  <ScoreCell value={uc.businessValue} confidence={uc.confidenceValue} />
                </td>
                <td className="px-3 py-3 text-right align-top">
                  <ScoreCell
                    value={uc.implementationEffort}
                    confidence={uc.confidenceEffort}
                  />
                </td>

                <td className="px-3 py-3 align-top">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: TIER_DOT[uc.aiActTier] }}
                      aria-hidden="true"
                    />
                    <span className="text-[12px] font-medium text-ink">
                      {TIER_LABELS[uc.aiActTier]}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] text-ink-subtle">
                    {uc.aiActAppliesFrom
                      ? `from ${formatIsoDate(uc.aiActAppliesFrom)}`
                      : "no dated obligation"}
                  </span>
                </td>

                <td className="px-3 py-3 align-top">
                  {uc.reviewStatus === "ai-suggested" && review.required ? (
                    <Badge tone="limited">Awaiting review</Badge>
                  ) : uc.reviewStatus === "human-reviewed" ? (
                    <Badge tone="teal">Reviewed</Badge>
                  ) : uc.reviewStatus === "human-overridden" ? (
                    <Badge tone="navy">Overridden</Badge>
                  ) : (
                    <Badge tone="neutral">AI suggested</Badge>
                  )}
                </td>

                <td className="tabular px-3 py-3 text-right align-top text-[13px] font-medium text-ink">
                  {uc.quickWinScore}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ScoreCell({ value, confidence }: { value: number; confidence: number }) {
  return (
    <span className="block">
      <span className="tabular text-[13px] font-medium text-ink">{value}</span>
      <span
        className={cn(
          "tabular mt-0.5 block text-[10px]",
          confidence < 70 ? "text-risk-limited" : "text-ink-subtle",
        )}
      >
        {confidence}%
      </span>
    </span>
  );
}
