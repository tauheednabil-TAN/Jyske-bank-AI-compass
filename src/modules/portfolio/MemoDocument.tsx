import { formatIsoDate, formatTimestamp } from "../../lib/format";
import type { SteeringMemo } from "../../lib/memo";
import { TIER_LABELS, type UseCase } from "../../types/domain";

/**
 * The memo, laid out to print to one A4 page via window.print().
 *
 * Everything in the compliance table below is rendered from the stored
 * classification. The model wrote the argument; it did not write a single
 * article number or date on this page.
 */
export function MemoDocument({
  memo,
  useCases,
}: {
  memo: SteeringMemo;
  useCases: UseCase[];
}) {
  const byId = new Map(useCases.map((u) => [u.id, u]));
  const totalHours = useCases.reduce(
    (s, u) => s + u.estimatedHoursSavedPerMonth,
    0,
  );

  return (
    <article className="print-surface mx-auto max-w-[820px] bg-surface px-10 py-9 text-ink">
      {/* Letterhead */}
      <header className="flex items-start justify-between gap-6 border-b border-ink/15 pb-4">
        <div>
          <p className="label-caps">Decision memo · AI use case portfolio</p>
          <h1 className="mt-1.5 text-[19px] font-semibold leading-tight">
            {memo.title}
          </h1>
        </div>
        <div className="shrink-0 text-right text-[10px] leading-relaxed text-ink-subtle">
          <p>{formatIsoDate(memo.generatedAt)}</p>
          <p>{useCases.length} use cases</p>
          <p className="tabular">{totalHours} h/month estimated</p>
        </div>
      </header>

      {/* Recommendation */}
      <section className="print-break-avoid mt-5">
        <h2 className="label-caps">Recommendation</h2>
        <p className="mt-1.5 text-[13px] font-medium leading-relaxed">
          {memo.recommendation}
        </p>
      </section>

      {/* Rationale */}
      <section className="print-break-avoid mt-5">
        <h2 className="label-caps">Rationale</h2>
        <div className="mt-1.5 space-y-2">
          {memo.rationale.map((p, i) => (
            <p key={i} className="text-[12px] leading-relaxed text-ink-muted">
              {p}
            </p>
          ))}
        </div>
      </section>

      {/* Risk — narrative from the model, table from the rule layer */}
      <section className="print-break-avoid mt-5">
        <h2 className="label-caps">Risk and regulatory position</h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
          {memo.riskNarrative}
        </p>

        <table className="mt-3 w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-y border-ink/15 text-left">
              <th className="py-1.5 pr-3 font-medium">Use case</th>
              <th className="py-1.5 pr-3 font-medium">Tier</th>
              <th className="py-1.5 pr-3 font-medium">Provisions engaged</th>
              <th className="py-1.5 font-medium whitespace-nowrap">
                Obligations from
              </th>
            </tr>
          </thead>
          <tbody>
            {useCases.map((uc) => (
              <tr key={uc.id} className="border-b border-ink/8 align-top">
                <td className="py-1.5 pr-3">{uc.titleEn}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap">
                  {TIER_LABELS[uc.aiActTier]}
                </td>
                <td className="py-1.5 pr-3 text-ink-muted">
                  {uc.aiActArticles.length ? uc.aiActArticles.join(", ") : "—"}
                </td>
                <td className="py-1.5 whitespace-nowrap text-ink-muted">
                  {uc.aiActAppliesFrom
                    ? formatIsoDate(uc.aiActAppliesFrom)
                    : "No dated obligation"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-subtle">
          Classifications produced by a deterministic rule layer, not by a
          language model. Annex III high-risk obligations were deferred to
          2 December 2027 by the Digital Omnibus on AI; Article 50 transparency
          obligations were not deferred and apply from 2 August 2026. This is an
          engineering triage output, not a legal opinion.
        </p>
      </section>

      {/* Sequencing */}
      <section className="print-break-avoid mt-5">
        <h2 className="label-caps">Proposed sequencing</h2>
        <ol className="mt-1.5 space-y-2">
          {memo.sequencing.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="tabular mt-px w-4 shrink-0 text-[11px] font-semibold text-navy">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-medium">
                  {step.phase}
                  {step.timing ? (
                    <span className="font-normal text-ink-subtle">
                      {" "}
                      · {step.timing}
                    </span>
                  ) : null}
                </p>
                {step.useCaseIds.length > 0 ? (
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {step.useCaseIds
                      .map((id) => byId.get(id)?.titleEn ?? id)
                      .join(" · ")}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                  {step.justification}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* The ask */}
      <section className="print-break-avoid mt-5 rounded-md border border-ink/15 px-4 py-3">
        <h2 className="label-caps">Decision requested</h2>
        <ul className="mt-1.5 space-y-1.5">
          {memo.decisionsRequested.map((d, i) => (
            <li key={i} className="flex gap-2 text-[12px] leading-relaxed">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink" />
              {d}
            </li>
          ))}
        </ul>
        {memo.outOfScope ? (
          <p className="mt-2.5 border-t border-ink/10 pt-2 text-[11px] leading-relaxed text-ink-muted">
            <strong className="font-medium text-ink">Not in scope:</strong>{" "}
            {memo.outOfScope}
          </p>
        ) : null}
      </section>

      <footer className="mt-6 border-t border-ink/15 pt-2.5 text-[9.5px] leading-relaxed text-ink-subtle">
        <p>
          Generated {formatTimestamp(memo.generatedAt)} · narrative sections
          drafted by {memo.model}, prompt {memo.promptVersion} · risk
          classifications and dates rendered from the deterministic rule layer ·
          value, effort and hours-saved figures are model estimates for ranking,
          not budget figures · all underlying use case data in this proof of
          concept is synthetic.
        </p>
      </footer>
    </article>
  );
}
