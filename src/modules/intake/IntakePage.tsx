import { useRef, useState } from "react";
import { PageHeader } from "../../components/AppShell";
import { AssessmentPanel } from "../../components/AssessmentPanel";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { IconAlert, IconShield } from "../../components/ui/Icons";
import { INTAKE_EXAMPLES } from "../../data/examples";
import { useApiKeyStatus } from "../../lib/apiKey";
import { MissingApiKeyError, ModelCallError } from "../../lib/gemini";
import { runTriage, type TriageStage } from "../../lib/triage";
import { useT } from "../../lib/i18n";
import { cn } from "../../lib/cn";
import { navigate } from "../../lib/router";
import { useStore } from "../../store/useStore";
import {
  DEPARTMENTS,
  type Department,
  type OutputLanguage,
  type UseCase,
} from "../../types/domain";

type Status =
  | { kind: "idle" }
  | { kind: "running"; stage: TriageStage }
  | { kind: "done"; useCase: UseCase }
  | { kind: "error"; message: string; retryable: boolean };

export function IntakePage() {
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState<Department>("Retail Banking");
  const [submittedBy, setSubmittedBy] = useState("");
  const [language, setLanguage] = useState<OutputLanguage>("en");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [saved, setSaved] = useState(false);

  const addUseCase = useStore((s) => s.addUseCase);
  const { hasKey } = useApiKeyStatus();
  const t = useT();
  const abortRef = useRef<AbortController | null>(null);

  const canRun = description.trim().length >= 20 && hasKey;

  async function run() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSaved(false);
    setStatus({ kind: "running", stage: "calling-model" });
    try {
      const useCase = await runTriage(
        { description, department, submittedBy, language },
        {
          signal: controller.signal,
          onStage: (stage) => setStatus({ kind: "running", stage }),
        },
      );
      setStatus({ kind: "done", useCase });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof MissingApiKeyError) {
        setStatus({ kind: "error", message: err.message, retryable: false });
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      setStatus({
        kind: "error",
        message,
        retryable: err instanceof ModelCallError ? err.retryable : true,
      });
    }
  }

  function loadExample(id: string) {
    const ex = INTAKE_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setDescription(ex.description);
    setDepartment(ex.department);
    setSubmittedBy(ex.submittedBy);
    setLanguage(ex.language);
    setStatus({ kind: "idle" });
    setSaved(false);
  }

  return (
    <>
      <PageHeader title={t("intake.title")} lede={t("intake.lede")} />

      <div className="grid grid-cols-[minmax(380px,440px)_1fr] items-start gap-6 px-8 py-6">
        {/* ---------------------------- Left: form --------------------------- */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader
              title={t("intake.examplesTitle")}
              caption={t("intake.examplesCaption")}
            />
            <CardBody className="space-y-2">
              {INTAKE_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => loadExample(ex.id)}
                  className="block w-full rounded-md border border-line px-3 py-2.5 text-left transition-colors hover:border-navy/30 hover:bg-navy-tint/50"
                >
                  <span className="block text-xs font-medium text-ink">
                    {ex.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-ink-subtle">
                    {ex.hint}
                  </span>
                </button>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t("intake.formTitle")} />
            <CardBody className="space-y-4">
              <div>
                <label htmlFor="description" className="label-caps mb-1.5 block">
                  {t("intake.describe")}
                </label>
                <textarea
                  id="description"
                  rows={8}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Beskriv problemet med dine egne ord — f.eks. »Vi bruger 3 timer om ugen på manuelt at slå pensionsregler op for kunder.«&#10;&#10;Describe the problem in your own words — e.g. “We spend 3 hours a week manually looking up pension rules for customers.”"
                  className="w-full resize-y rounded-md border border-line-strong bg-surface px-3 py-2.5 text-sm leading-relaxed placeholder:text-ink-subtle/60"
                />
                <p className="mt-1 text-[11px] text-ink-subtle">
                  {t("intake.charCount", { n: description.trim().length })}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="department" className="label-caps mb-1.5 block">
                    {t("common.department")}
                  </label>
                  <select
                    id="department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as Department)}
                    className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="submitter" className="label-caps mb-1.5 block">
                    {t("intake.yourName")}
                  </label>
                  <input
                    id="submitter"
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder={t("intake.optional")}
                    className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm placeholder:text-ink-subtle/60"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="label-caps mb-1.5">
                  {t("intake.outputLanguage")}
                </legend>
                <div
                  className="inline-flex rounded-md border border-line-strong p-0.5"
                  role="radiogroup"
                  aria-label={t("intake.outputLanguage")}
                >
                  {(["da", "en"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={language === l}
                      onClick={() => setLanguage(l)}
                      className={cn(
                        "rounded px-3 py-1 text-xs font-medium transition-colors",
                        language === l
                          ? "bg-navy text-white"
                          : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {l === "da" ? "Dansk" : "English"}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-ink-subtle">
                  {t("intake.outputLanguageHelp")}
                </p>
              </fieldset>

              <div className="flex items-center gap-3 border-t border-line pt-4">
                <Button
                  variant="primary"
                  onClick={run}
                  disabled={!canRun || status.kind === "running"}
                >
                  {status.kind === "running"
                    ? t("intake.running")
                    : t("intake.run")}
                </Button>
                {!hasKey ? (
                  <span className="text-[11px] leading-snug text-risk-limited">
                    {t("intake.needKey")}
                  </span>
                ) : null}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* --------------------------- Right: result ------------------------- */}
        <div className="min-w-0">
          {status.kind === "idle" ? <EmptyState /> : null}
          {status.kind === "running" ? <RunningState stage={status.stage} /> : null}
          {status.kind === "error" ? (
            <ErrorState
              message={status.message}
              retryable={status.retryable}
              onRetry={run}
            />
          ) : null}
          {status.kind === "done" ? (
            <Card>
              <CardBody className="p-6">
                <AssessmentPanel
                  useCase={status.useCase}
                  saved={saved}
                  onSave={() => {
                    addUseCase(status.useCase);
                    setSaved(true);
                  }}
                />
                {saved ? (
                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                    <p className="text-[11px] text-ink-subtle">
                      {t("intake.savedNote")}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto"
                      onClick={() => navigate("portfolio")}
                    >
                      {t("intake.openPortfolio")}
                    </Button>
                  </div>
                ) : null}
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */

function EmptyState() {
  const t = useT();
  return (
    <Card>
      <CardBody className="px-6 py-10">
        <div className="mx-auto max-w-md text-center">
          <IconShield className="mx-auto h-6 w-6 text-ink-subtle" />
          <h2 className="mt-3 text-sm font-semibold text-ink">
            {t("intake.emptyTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {t("intake.emptyBody")}
          </p>
          <div className="mt-6 space-y-2 text-left">
            {[
              "A model produces the value, effort and pattern judgement — and is never asked for a legal citation.",
              "A deterministic rule layer then classifies the AI Act tier. It can raise the model's tier, never lower it.",
              "Anything high risk, prohibited or below 70% confidence is routed to a human before it moves.",
            ].map((line, i) => (
              <div
                key={line}
                className="flex gap-2.5 rounded-md border border-line bg-canvas px-3 py-2.5"
              >
                <span className="tabular mt-px text-[11px] font-semibold text-navy">
                  {i + 1}
                </span>
                <span className="text-[11px] leading-relaxed text-ink-muted">
                  {line}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

const STAGES: { key: TriageStage; label: string; detail: string }[] = [
  {
    key: "calling-model",
    label: "Qualifying the problem",
    detail: "gemini-3.6-flash · thinking_level medium",
  },
  {
    key: "rule-layer",
    label: "Running the deterministic AI Act rule layer",
    detail: "Local, no model call — escalate only",
  },
];

function RunningState({ stage }: { stage: TriageStage }) {
  const activeIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <Card>
      <CardBody className="p-6">
        <div className="space-y-2.5">
          {STAGES.map((s, i) => {
            const done = i < activeIndex;
            const active = i === activeIndex;
            return (
              <div
                key={s.key}
                className={cn(
                  "flex items-center gap-3 rounded-md border px-3.5 py-3",
                  active
                    ? "border-navy/25 bg-navy-tint"
                    : "border-line bg-canvas",
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    done ? "bg-teal" : active ? "animate-pulse bg-navy" : "bg-line-strong",
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "flex-1 text-xs font-medium",
                    active ? "text-navy" : done ? "text-ink" : "text-ink-subtle",
                  )}
                >
                  {s.label}
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">
                  {s.detail}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="h-5 w-2/3 rounded bg-line/70" />
          <div className="grid grid-cols-2 gap-6 rounded-lg border border-line px-5 py-4">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-2.5 w-24 rounded bg-line/70" />
                <div className="h-6 w-10 rounded bg-line/70" />
                <div className="h-1.5 w-full rounded bg-line/70" />
              </div>
            ))}
          </div>
          <div className="h-24 rounded-lg border border-line bg-canvas" />
        </div>

        <p className="mt-4 text-[11px] text-ink-subtle" role="status">
          Assessing. Typically 5–12 seconds.
        </p>
      </CardBody>
    </Card>
  );
}

function ErrorState({
  message,
  retryable,
  onRetry,
}: {
  message: string;
  retryable: boolean;
  onRetry: () => void;
}) {
  const t = useT();
  return (
    <Card className="border-risk-high/30">
      <CardBody className="p-6">
        <div className="flex items-start gap-2.5">
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-risk-high">
              {t("intake.failed")}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {retryable
                ? "This looks like a transient failure. The call was already retried automatically before surfacing here."
                : "This is not a transient failure — retrying without changing something is unlikely to help."}
            </p>
            <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-canvas p-3 font-mono text-[11px] leading-relaxed text-ink-muted">
              {message}
            </pre>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={onRetry}>
                {t("common.retry")}
              </Button>
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
