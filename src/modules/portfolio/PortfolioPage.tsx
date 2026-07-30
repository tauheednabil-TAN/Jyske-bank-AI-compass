import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../../components/AppShell";
import { AssessmentPanel } from "../../components/AssessmentPanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { TIER_DOT } from "../../components/ui/RiskBadge";
import { MemoPanel } from "./MemoPanel";
import { PortfolioTable } from "./PortfolioTable";
import { ValueEffortMatrix } from "./ValueEffortMatrix";
import { buildSeedPortfolio } from "../../data/seed";
import { useApiKeyStatus } from "../../lib/apiKey";
import { useT } from "../../lib/i18n";
import { cn } from "../../lib/cn";
import { needsHumanReview } from "../../lib/review";
import { useStore } from "../../store/useStore";
import {
  DEPARTMENTS,
  TIER_LABELS,
  type AiActTier,
  type Department,
  type ReviewStatus,
  type UseCase,
} from "../../types/domain";

const TIERS: AiActTier[] = ["minimal", "limited", "high", "prohibited"];
const STATUSES: ReviewStatus[] = [
  "ai-suggested",
  "human-reviewed",
  "human-overridden",
];

const MEMO_MIN = 3;
const MEMO_MAX = 5;

export function PortfolioPage() {
  const useCases = useStore((s) => s.useCases);
  const seedOnce = useStore((s) => s.seedOnce);
  const resetToSeed = useStore((s) => s.resetToSeed);
  const memoSelection = useStore((s) => s.memoSelection);
  const toggleMemoSelection = useStore((s) => s.toggleMemoSelection);
  const clearMemoSelection = useStore((s) => s.clearMemoSelection);
  const { hasKey } = useApiKeyStatus();
  const t = useT();

  const [department, setDepartment] = useState<Department | "all">("all");
  const [tier, setTier] = useState<AiActTier | "all">("all");
  const [status, setStatus] = useState<ReviewStatus | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [memoOpen, setMemoOpen] = useState(false);

  // Load the synthetic demo portfolio the first time the board is opened.
  useEffect(() => {
    seedOnce(buildSeedPortfolio());
  }, [seedOnce]);

  const filtered = useMemo(
    () =>
      useCases.filter(
        (uc) =>
          (department === "all" || uc.department === department) &&
          (tier === "all" || uc.aiActTier === tier) &&
          (status === "all" || uc.reviewStatus === status),
      ),
    [useCases, department, tier, status],
  );

  const stats = useMemo(() => summarise(useCases), [useCases]);

  const selected = useMemo(
    () =>
      memoSelection
        .map((id) => useCases.find((u) => u.id === id))
        .filter((u): u is UseCase => Boolean(u)),
    [memoSelection, useCases],
  );

  const open = openId ? useCases.find((u) => u.id === openId) : undefined;
  const memoReady =
    selected.length >= MEMO_MIN && selected.length <= MEMO_MAX && hasKey;

  return (
    <>
      <PageHeader
        title={t("portfolio.title")}
        lede={t("portfolio.lede")}
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetToSeed(buildSeedPortfolio());
              setOpenId(null);
            }}
          >
            {t("portfolio.reset")}
          </Button>
        }
      />

      <div className="space-y-6 px-8 py-6">
        {/* ------------------------------ Summary ------------------------- */}
        <div className="grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-line bg-line">
          <Stat
            label={t("portfolio.total")}
            value={String(stats.total)}
            detail={`${stats.synthetic} synthetic · ${stats.total - stats.synthetic} submitted here`}
          />
          <Stat
            label={t("portfolio.awaiting")}
            value={String(stats.awaiting)}
            detail={t("portfolio.awaitingDetail")}
            tone={stats.awaiting > 0 ? "warn" : undefined}
          />
          <div className="bg-surface px-4 py-3.5">
            <span className="label-caps">{t("portfolio.byTier")}</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TIERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier((cur) => (cur === t ? "all" : t))}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] transition-colors",
                    tier === t
                      ? "border-navy/30 bg-navy-tint text-navy"
                      : "border-line text-ink-muted hover:bg-canvas",
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: TIER_DOT[t] }}
                    aria-hidden="true"
                  />
                  <span className="tabular font-medium">{stats.byTier[t]}</span>
                  <span>{TIER_LABELS[t].replace(" risk", "")}</span>
                </button>
              ))}
            </div>
          </div>
          <Stat
            label={t("portfolio.saving")}
            value={`${stats.hours.toLocaleString("en-GB")} h`}
            detail={t("portfolio.savingDetail")}
          />
        </div>

        {/* ------------------------------ Matrix -------------------------- */}
        <Card>
          <CardHeader
            title={t("portfolio.matrixTitle")}
            caption={t("portfolio.matrixCaption")}
          />
          <CardBody>
            <ValueEffortMatrix useCases={filtered} onSelect={setOpenId} />
          </CardBody>
        </Card>

        {/* ------------------------------ Memo bar ------------------------ */}
        <div
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg border px-5 py-4",
            selected.length > 0
              ? "border-navy/25 bg-navy-tint/50"
              : "border-line bg-surface",
          )}
        >
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-ink">
              {t("portfolio.memoTitle")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("portfolio.memoBody")}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="tabular text-xs text-ink-muted">
              {selected.length} {t("common.selected")}
            </span>
            {selected.length > 0 ? (
              <Button variant="ghost" size="sm" onClick={clearMemoSelection}>
                {t("common.clear")}
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              disabled={!memoReady}
              onClick={() => setMemoOpen(true)}
            >
              {t("portfolio.memoGenerate")}
            </Button>
          </div>
          {!hasKey ? (
            <p className="w-full text-[11px] text-risk-limited">
              Add an API key to generate the memo.
            </p>
          ) : selected.length > 0 && selected.length < MEMO_MIN ? (
            <p className="w-full text-[11px] text-ink-subtle">
              Select at least {MEMO_MIN}. A memo about one use case is an email.
            </p>
          ) : selected.length > MEMO_MAX ? (
            <p className="w-full text-[11px] text-risk-limited">
              {selected.length} selected — a one-page memo holds at most{" "}
              {MEMO_MAX}.
            </p>
          ) : null}
        </div>

        {/* ------------------------------ Table --------------------------- */}
        <Card>
          <CardHeader
            title={t("portfolio.allUseCases")}
            caption={`${filtered.length} of ${useCases.length} shown`}
            actions={
              <div className="flex items-center gap-2">
                <Filter
                  id="filter-department"
                  label={t("common.department")}
                  allLabel={t("common.all")}
                  value={department}
                  options={DEPARTMENTS}
                  onChange={(v) => setDepartment(v as Department | "all")}
                />
                <Filter
                  id="filter-tier"
                  label={t("common.tier")}
                  allLabel={t("common.all")}
                  value={tier}
                  options={TIERS}
                  labels={TIER_LABELS}
                  onChange={(v) => setTier(v as AiActTier | "all")}
                />
                <Filter
                  id="filter-status"
                  label={t("common.status")}
                  allLabel={t("common.all")}
                  value={status}
                  options={STATUSES}
                  labels={{
                    "ai-suggested": t("status.ai-suggested"),
                    "human-reviewed": t("status.human-reviewed"),
                    "human-overridden": t("status.human-overridden"),
                  }}
                  onChange={(v) => setStatus(v as ReviewStatus | "all")}
                />
              </div>
            }
          />
          <PortfolioTable
            useCases={filtered}
            selection={memoSelection}
            onToggleSelect={toggleMemoSelection}
            onOpen={setOpenId}
          />
        </Card>

        <p className="text-[11px] leading-relaxed text-ink-subtle">
          The {stats.synthetic} pre-loaded use cases are synthetic and were
          written for this demo. Their risk tiers, citations, dates and scores
          are not hardcoded — they are produced by running the same deterministic
          rule layer over the descriptions that a live submission goes through.
        </p>
      </div>

      {/* ------------------------------ Detail ---------------------------- */}
      {open ? (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-ink/25"
          role="dialog"
          aria-modal="true"
          aria-label={`Assessment: ${open.titleEn}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpenId(null);
          }}
        >
          <button
            type="button"
            aria-label="Close assessment"
            className="flex-1 cursor-default"
            onClick={() => setOpenId(null)}
          />
          <div className="h-full w-[640px] overflow-y-auto border-l border-line bg-surface">
            <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-6 py-3">
              <Badge tone="neutral">Assessment</Badge>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto"
                onClick={() => setOpenId(null)}
              >
                Close
              </Button>
            </div>
            <div className="px-6 py-5">
              <AssessmentPanel useCase={open} />
            </div>
          </div>
        </div>
      ) : null}

      {memoOpen ? (
        <MemoPanel useCases={selected} onClose={() => setMemoOpen(false)} />
      ) : null}
    </>
  );
}

/* -------------------------------------------------------------------------- */

function summarise(useCases: UseCase[]) {
  const byTier: Record<AiActTier, number> = {
    minimal: 0,
    limited: 0,
    high: 0,
    prohibited: 0,
  };
  let awaiting = 0;
  let hours = 0;
  let synthetic = 0;

  for (const uc of useCases) {
    byTier[uc.aiActTier]++;
    hours += uc.estimatedHoursSavedPerMonth;
    if (uc.isSynthetic) synthetic++;
    if (uc.reviewStatus === "ai-suggested" && needsHumanReview(uc).required) {
      awaiting++;
    }
  }

  return { total: useCases.length, byTier, awaiting, hours, synthetic };
}

function Stat({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: "warn";
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <span className="label-caps">{label}</span>
      <p
        className={cn(
          "tabular mt-1.5 text-xl font-semibold leading-none",
          tone === "warn" ? "text-risk-limited" : "text-ink",
        )}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[11px] leading-snug text-ink-subtle">{detail}</p>
    </div>
  );
}

function Filter<T extends string>({
  id,
  label,
  allLabel,
  value,
  options,
  labels,
  onChange,
}: {
  /** Stable regardless of interface language — the label text is not. */
  id: string;
  label: string;
  allLabel: string;
  value: T | "all";
  options: readonly T[];
  labels?: Record<T, string>;
  onChange: (v: string) => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <label htmlFor={id} className="sr-only">
        Filter by {label.toLowerCase()}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "rounded-md border px-2 py-1 text-xs",
          value === "all"
            ? "border-line-strong bg-surface text-ink-muted"
            : "border-navy/30 bg-navy-tint text-navy",
        )}
      >
        <option value="all">
          {label}: {allLabel}
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {labels ? labels[o] : o}
          </option>
        ))}
      </select>
    </span>
  );
}
