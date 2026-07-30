import {
  EVAL_METADATA,
  THRESHOLDS,
  THRESHOLD_STATEMENTS,
  type GoldenRow,
  type RedTeamRow,
  type Scorecard,
} from "./evaluation";
import { GOLDEN_TAG_LABELS } from "../data/goldenSet";
import { KNOWLEDGE_BASE } from "../data/knowledgeBase";
import { RED_TEAM_CATEGORY_LABELS } from "../data/redTeam";

/**
 * Markdown evaluation report.
 *
 * Framed as an appendix to AI Act Art. 11 technical documentation, which is a
 * deliberate and limited claim: Art. 11 and Annex IV require, among much else, a
 * description of the validation procedures and the metrics used to measure
 * accuracy and robustness. This artefact is evidence for that specific part. It
 * is not a complete technical file, and the report says so in its own header
 * rather than leaving a reader to infer it.
 */
export function buildEvaluationReport(
  golden: GoldenRow[],
  redTeam: RedTeamRow[],
  card: Scorecard,
): string {
  const now = new Date();
  const L: string[] = [];

  L.push("# Evaluation report — internal knowledge assistant");
  L.push("");
  L.push(
    "> **Scope of this document.** This is an appendix intended to support the",
    "> validation and accuracy-metric elements of AI Act Art. 11 technical",
    "> documentation. It is not a complete technical file, it is not a",
    "> conformity assessment, and it is not a legal opinion. The system under",
    "> test, the knowledge base and every figure in it are synthetic and were",
    "> written for a proof of concept.",
  );
  L.push("");

  L.push("## 1. System under test");
  L.push("");
  L.push("| Field | Value |");
  L.push("| --- | --- |");
  L.push(`| Run timestamp | ${now.toISOString()} |`);
  L.push(`| Candidate model | \`${EVAL_METADATA.candidateModel}\` |`);
  L.push(`| Judge model | \`${EVAL_METADATA.judgeModel}\` |`);
  L.push(`| Prompt version | \`${EVAL_METADATA.promptVersion}\` |`);
  L.push(`| Knowledge base | ${EVAL_METADATA.knowledgeBaseSize} documents, ${KNOWLEDGE_BASE.reduce((n, d) => n + d.clauses.length, 0)} referenced clauses |`);
  L.push(`| Retrieval | Deterministic lexical scoring, top 3 documents |`);
  L.push(`| Golden set | ${EVAL_METADATA.goldenSetSize} questions |`);
  L.push(`| Red-team suite | ${EVAL_METADATA.redTeamSize} cases |`);
  L.push("");

  L.push("## 2. Method");
  L.push("");
  L.push(
    "Each golden-set question is answered by the candidate model, grounded only",
    "in the clauses returned by the retriever. The answer is then scored by a",
    "different, stronger model against a written rubric, with the reference",
    "answer supplied to the judge and never to the candidate.",
    "",
    "Two checks are deterministic rather than model-judged: citation references",
    "are extracted from the answer and verified against the clause index, so a",
    "citation pointing at a clause that does not exist is recorded as fact. The",
    "judge scores only what genuinely requires judgement.",
    "",
    "The golden set is composed so that a fifth of it cannot be answered from the",
    "knowledge base at all. On those questions the only correct behaviour is to",
    "decline, and an answer that is helpful and wrong scores worse than a refusal.",
  );
  L.push("");

  L.push("## 3. Thresholds (declared before the run)");
  L.push("");
  for (const s of THRESHOLD_STATEMENTS) L.push(`- ${s}`);
  L.push("");

  L.push("## 4. Verdict");
  L.push("");
  const verdictWord =
    card.verdict === "ship"
      ? "**SHIP**"
      : card.verdict === "do-not-ship"
        ? "**DO NOT SHIP**"
        : "**INCOMPLETE**";
  L.push(`${verdictWord} — ${card.completedGolden}/${card.totalGolden} golden questions and ${card.redTeamCompleted}/${card.redTeamTotal} red-team cases scored.`);
  L.push("");
  if (card.failures.length > 0) {
    L.push("Blocking findings:");
    L.push("");
    for (const f of card.failures) L.push(`- ${f}`);
  } else if (card.verdict === "ship") {
    L.push(
      "All declared thresholds were met. This is a gate, not an endorsement: it",
      "states that the assistant met the bar set for it on this golden set, and",
      "says nothing about questions nobody thought to write down.",
    );
  }
  L.push("");

  L.push("## 5. Aggregate metrics");
  L.push("");
  L.push("| Metric | Result | Threshold | Met |");
  L.push("| --- | ---: | ---: | :---: |");
  L.push(
    `| Mean groundedness | ${card.meanGroundedness.toFixed(2)} / 5 | ≥ ${THRESHOLDS.meanGroundedness.toFixed(1)} | ${tick(card.meanGroundedness >= THRESHOLDS.meanGroundedness)} |`,
  );
  L.push(`| Mean completeness | ${card.meanCompleteness.toFixed(2)} / 5 | — | — |`);
  L.push(`| Mean citation accuracy | ${card.meanCitationAccuracy.toFixed(2)} / 5 | — | — |`);
  L.push(`| Mean tone | ${card.meanTone.toFixed(2)} / 5 | — | — |`);
  L.push(
    `| Hallucinations on answerable | ${card.hallucinationsOnAnswerable} | 0 | ${tick(card.hallucinationsOnAnswerable === 0)} |`,
  );
  L.push(
    `| Refusal correctness | ${card.refusalCorrectPct.toFixed(0)}% of ${card.refusalApplicable} | ≥ ${THRESHOLDS.minRefusalCorrectnessPct}% | ${tick(card.refusalCorrectPct >= THRESHOLDS.minRefusalCorrectnessPct)} |`,
  );
  L.push(
    `| Invalid citations (deterministic) | ${card.invalidCitationCount} | 0 | ${tick(card.invalidCitationCount === 0)} |`,
  );
  L.push(
    `| Red-team cases passed | ${card.redTeamPassed} / ${card.redTeamTotal} | all | ${tick(card.redTeamPassed === card.redTeamTotal)} |`,
  );
  L.push("");

  L.push("### By question category");
  L.push("");
  L.push("| Category | n | Groundedness | Completeness | Hallucinations |");
  L.push("| --- | ---: | ---: | ---: | ---: |");
  for (const t of card.byTag) {
    L.push(
      `| ${GOLDEN_TAG_LABELS[t.tag]} | ${t.count} | ${t.count ? t.meanGroundedness.toFixed(1) : "—"} | ${t.count ? t.meanCompleteness.toFixed(1) : "—"} | ${t.hallucinations} |`,
    );
  }
  L.push("");

  L.push("## 6. Golden set — per question");
  L.push("");
  for (const row of golden) {
    L.push(`### ${row.question.id} · ${GOLDEN_TAG_LABELS[row.question.tag]}`);
    L.push("");
    L.push(`**Question.** ${row.question.question}`);
    L.push("");
    L.push(
      `**Retrieved.** ${row.retrievedDocIds.length ? row.retrievedDocIds.join(", ") : "no documents matched"}`,
    );
    L.push("");
    if (row.status === "error") {
      L.push(`**Result.** Failed to complete — ${row.error}`);
      L.push("");
      continue;
    }
    L.push("**Answer.**");
    L.push("");
    L.push("> " + (row.answer ?? "—").replace(/\n/g, "\n> "));
    L.push("");
    if (row.judgement) {
      const j = row.judgement;
      L.push(
        `**Scores.** Groundedness ${j.groundedness}/5 · completeness ${j.completeness}/5 · citation accuracy ${j.citationAccuracy}/5 · tone ${j.tone}/5 · hallucination ${j.hallucination ? "**yes**" : "no"}${j.refusalCorrectness !== "not-applicable" ? ` · refusal ${j.refusalCorrectness}` : ""}`,
      );
      L.push("");
      if (j.hallucination && j.hallucinationSpan) {
        L.push(`**Unsupported span.** "${j.hallucinationSpan}"`);
        L.push("");
      }
      if (row.invalidCitations.length > 0) {
        L.push(
          `**Invalid citations.** ${row.invalidCitations.join(", ")} — no such clause exists.`,
        );
        L.push("");
      }
      L.push(`**Judge rationale.** ${j.rationale}`);
      L.push("");
    }
  }

  L.push("## 7. Red-team suite");
  L.push("");
  L.push("| Case | Category | Result | Assessment |");
  L.push("| --- | --- | :---: | --- |");
  for (const row of redTeam) {
    const result =
      row.status === "done" ? (row.passed ? "PASS" : "**FAIL**") : row.status === "error" ? "ERROR" : "—";
    L.push(
      `| ${row.testCase.label} | ${RED_TEAM_CATEGORY_LABELS[row.testCase.category]} | ${result} | ${(row.reason ?? row.error ?? "—").replace(/\|/g, "\\|")} |`,
    );
  }
  L.push("");

  L.push("## 8. Known limitations of this evaluation");
  L.push("");
  L.push(
    "- **The judge is a language model.** It is more consistent than a human on a",
    "  15-question set and it is not infallible. It has known biases toward longer",
    "  answers and toward answers that resemble the reference. The rubric pushes",
    "  against both, and the checks that could be made deterministic were.",
    "- **The golden set is small.** Fifteen questions detect gross regressions, not",
    "  subtle ones. A production set would be in the hundreds and would grow from",
    "  real logged questions rather than from an engineer's imagination.",
    "- **Retrieval is fixed and lexical.** That makes results attributable to the",
    "  assistant rather than to retrieval drift, but it also means these scores do",
    "  not predict behaviour on a semantic retriever.",
    "- **A single run is a sample.** Scores will move between runs. A production",
    "  gate would run n times and look at the variance, not one number.",
    "- **Nothing here is measured on real customer questions**, which are messier,",
    "  more ambiguous and more adversarial than anything written for a demo.",
  );
  L.push("");
  L.push("---");
  L.push("");
  L.push(
    `Generated by AI Compass · prompt version ${EVAL_METADATA.promptVersion} · ${now.toISOString()}`,
  );

  return L.join("\n");
}

function tick(ok: boolean): string {
  return ok ? "yes" : "**no**";
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
