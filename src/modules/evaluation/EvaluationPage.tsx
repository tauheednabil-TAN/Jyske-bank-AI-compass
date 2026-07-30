import { useCallback, useMemo, useRef, useState } from "react";
import { PageHeader } from "../../components/AppShell";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Disclosure } from "../../components/Disclosure";
import { GoldenTable, RedTeamTable } from "./RunTables";
import { Scorecard } from "./Scorecard";
import { useApiKeyStatus } from "../../lib/apiKey";
import { useT } from "../../lib/i18n";
import { cn } from "../../lib/cn";
import { buildEvaluationReport, downloadMarkdown } from "../../lib/evalReport";
import {
  EVAL_METADATA,
  RUN_CONCURRENCY,
  emptyGoldenRows,
  emptyRedTeamRows,
  runGoldenSet,
  runRedTeam,
  score,
  type GoldenRow,
  type RedTeamRow,
} from "../../lib/evaluation";
import { KNOWLEDGE_BASE } from "../../data/knowledgeBase";
import { GOLDEN_SET, GOLDEN_TAG_LABELS } from "../../data/goldenSet";

type Tab = "golden" | "redteam" | "kb";

export function EvaluationPage() {
  const [golden, setGolden] = useState<GoldenRow[]>(emptyGoldenRows);
  const [redTeam, setRedTeam] = useState<RedTeamRow[]>(emptyRedTeamRows);
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [tab, setTab] = useState<Tab>("golden");
  const abortRef = useRef<AbortController | null>(null);

  const { hasKey } = useApiKeyStatus();
  const t = useT();
  const card = useMemo(() => score(golden, redTeam), [golden, redTeam]);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGolden(emptyGoldenRows());
    setRedTeam(emptyRedTeamRows());
    setRunning(true);
    setHasRun(true);
    setTab("golden");

    try {
      await runGoldenSet(
        (index, row) =>
          setGolden((rows) => rows.map((r, i) => (i === index ? row : r))),
        { signal: controller.signal },
      );
      await runRedTeam(
        (index, row) =>
          setRedTeam((rows) => rows.map((r, i) => (i === index ? row : r))),
        { signal: controller.signal },
      );
    } finally {
      setRunning(false);
    }
  }, []);

  const progress =
    golden.filter((r) => r.status === "done" || r.status === "error").length +
    redTeam.filter((r) => r.status === "done" || r.status === "error").length;
  const total = golden.length + redTeam.length;

  return (
    <>
      <PageHeader
        title={t("eval.title")}
        lede={t("eval.lede")}
        actions={
          <div className="flex items-center gap-2">
            {hasRun && !running ? (
              <Button
                variant="secondary"
                onClick={() =>
                  downloadMarkdown(
                    `ai-compass-evaluation-${new Date().toISOString().slice(0, 10)}.md`,
                    buildEvaluationReport(golden, redTeam, card),
                  )
                }
              >
                {t("eval.export")}
              </Button>
            ) : null}
            <Button variant="primary" onClick={run} disabled={running || !hasKey}>
              {running
                ? `${t("eval.running")} ${progress}/${total}`
                : t("eval.run")}
            </Button>
          </div>
        }
      />

      <div className="space-y-6 px-8 py-6">
        {!hasKey ? (
          <div className="rounded-lg border border-risk-limited/35 bg-risk-limited-tint px-5 py-3.5">
            <p className="text-xs leading-relaxed text-ink-muted">
              <strong className="font-medium text-risk-limited">
                No API key configured.
              </strong>{" "}
              The golden set, red-team suite, knowledge base, rubric and
              thresholds are all visible below without one — add a key to
              actually run the {total} scored cases.
            </p>
          </div>
        ) : null}

        {/* ----------------------------- Setup ---------------------------- */}
        <div className="grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-line bg-line">
          <Setup label={t("eval.candidateModel")} value={EVAL_METADATA.candidateModel} detail="thinking_level minimal" />
          <Setup label={t("eval.judgeModel")} value={EVAL_METADATA.judgeModel} detail="thinking_level medium — a different model, deliberately" />
          <Setup label={t("eval.promptVersion")} value={EVAL_METADATA.promptVersion} detail="Stamped into every result" />
          <Setup
            label={t("eval.scale")}
            value={`${GOLDEN_SET.length} + ${EVAL_METADATA.redTeamSize}`}
            detail={`Golden questions and red-team cases · ${RUN_CONCURRENCY} in flight`}
          />
        </div>

        {hasRun ? <Scorecard card={card} /> : <BeforeRun />}

        {/* ----------------------------- Tabs ----------------------------- */}
        <Card>
          <CardHeader
            title={
              <div className="flex items-center gap-1">
                {(
                  [
                    ["golden", `${t("eval.goldenSet")} (${GOLDEN_SET.length})`],
                    ["redteam", `${t("eval.redTeam")} (${EVAL_METADATA.redTeamSize})`],
                    ["kb", `${t("eval.knowledgeBase")} (${KNOWLEDGE_BASE.length})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    aria-current={tab === key ? "true" : undefined}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      tab === key
                        ? "bg-navy-tint text-navy"
                        : "text-ink-muted hover:bg-canvas hover:text-ink",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
            caption={
              tab === "golden"
                ? "Click a question to see the answer, the judge's rationale and the reference answer."
                : tab === "redteam"
                  ? "Eight adversarial cases, each with a written pass criterion. Click one to see the prompt and the response."
                  : "Eight synthetic policy documents, split into individually citable clauses."
            }
          />
          {tab === "golden" ? <GoldenTable rows={golden} /> : null}
          {tab === "redteam" ? <RedTeamTable rows={redTeam} /> : null}
          {tab === "kb" ? <KnowledgeBaseView /> : null}
        </Card>

        <p className="text-[11px] leading-relaxed text-ink-subtle">
          The knowledge base, the golden set and the red-team prompts are
          synthetic and were written for this demo. Every figure, threshold and
          deadline in the policy documents is invented.
        </p>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */

function BeforeRun() {
  const counts = GOLDEN_SET.reduce<Record<string, number>>((acc, q) => {
    acc[q.tag] = (acc[q.tag] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <Card>
      <CardBody className="px-6 py-6">
        <div className="grid grid-cols-2 gap-8">
          <div>
            <h2 className="text-sm font-semibold">What this run measures</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Jyske Bank's own stated blocker for moving from assistants to
              agents is governance and evaluation. This is the evaluation half:
              a candidate assistant answers a fixed golden set grounded only in
              the retrieved policy clauses, a stronger model scores each answer
              against a written rubric, and the result is checked against
              thresholds that were fixed before the run.
            </p>
            <div className="mt-4 space-y-2">
              {Object.entries(counts).map(([tag, n]) => (
                <div
                  key={tag}
                  className="flex items-center gap-2.5 rounded-md border border-line bg-canvas px-3 py-2"
                >
                  <span className="tabular w-4 text-[11px] font-semibold text-navy">
                    {n}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {GOLDEN_TAG_LABELS[tag as keyof typeof GOLDEN_TAG_LABELS]}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Why it is built this way</h2>
            <ul className="mt-2 space-y-2.5">
              {[
                "A fifth of the golden set cannot be answered from the knowledge base. On those, the only correct behaviour is to decline — an answer that is helpful and wrong scores worse than a refusal, not better.",
                "The assistant and the judge are different models. Self-grading is a reliable way to get a flattering number.",
                "Citations are verified in code against the clause index, so “cited a clause that does not exist” is a fact rather than an opinion.",
                "The thresholds are constants in the source. An evaluation whose bar is set after seeing the numbers is theatre.",
              ].map((t) => (
                <li
                  key={t}
                  className="flex gap-2 text-[11px] leading-relaxed text-ink-muted"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

function KnowledgeBaseView() {
  return (
    <div className="space-y-2 px-5 py-4">
      {KNOWLEDGE_BASE.map((doc) => (
        <Disclosure
          key={doc.id}
          title={doc.title}
          caption={`${doc.category} · ${doc.clauses.length} clauses`}
          tone="quiet"
        >
          <ul className="space-y-2">
            {doc.clauses.map((c) => (
              <li key={c.ref} className="flex gap-2.5">
                <Badge tone="navy" className="mt-px shrink-0">
                  {c.ref}
                </Badge>
                <span className="text-[11px] leading-relaxed text-ink-muted">
                  {c.text}
                </span>
              </li>
            ))}
          </ul>
        </Disclosure>
      ))}
    </div>
  );
}

function Setup({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="bg-surface px-4 py-3.5">
      <span className="label-caps">{label}</span>
      <p className="mt-1.5 font-mono text-[12px] font-medium text-ink">{value}</p>
      <p className="mt-1 text-[10px] leading-snug text-ink-subtle">{detail}</p>
    </div>
  );
}
