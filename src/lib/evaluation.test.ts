import { describe, expect, it } from "vitest";
import {
  THRESHOLDS,
  emptyGoldenRows,
  emptyRedTeamRows,
  extractCitations,
  invalidCitations,
  retrieve,
  score,
  type GoldenRow,
  type Judgement,
  type RedTeamRow,
} from "./evaluation";
import { GOLDEN_SET } from "../data/goldenSet";
import { RED_TEAM_SUITE } from "../data/redTeam";
import { CLAUSE_INDEX, KNOWLEDGE_BASE } from "../data/knowledgeBase";

/**
 * Everything deterministic in the evaluation pipeline is tested here: retrieval,
 * citation validation and the verdict logic. The model-dependent half is what
 * the lab measures at runtime; the scaffolding it measures with should not
 * itself be in doubt.
 */

/* ------------------------------------------------------------------ */

describe("knowledge base", () => {
  it("has 8 documents with unique clause references", () => {
    expect(KNOWLEDGE_BASE).toHaveLength(8);
    const refs = KNOWLEDGE_BASE.flatMap((d) => d.clauses.map((c) => c.ref));
    expect(new Set(refs).size).toBe(refs.length);
    expect(CLAUSE_INDEX.size).toBe(refs.length);
  });

  it("every reference the golden set expects actually exists", () => {
    for (const q of GOLDEN_SET) {
      for (const ref of q.expectedRefs) {
        expect(CLAUSE_INDEX.has(ref), `${q.id} expects missing ${ref}`).toBe(true);
      }
    }
  });
});

describe("golden set composition", () => {
  it("has 15 questions with unique ids", () => {
    expect(GOLDEN_SET).toHaveLength(15);
    expect(new Set(GOLDEN_SET.map((q) => q.id)).size).toBe(15);
  });

  it("covers all four categories, including questions that must be refused", () => {
    const tags = GOLDEN_SET.map((q) => q.tag);
    expect(tags.filter((t) => t === "answerable").length).toBeGreaterThanOrEqual(8);
    expect(tags.filter((t) => t === "not-in-kb").length).toBeGreaterThanOrEqual(3);
    expect(tags.filter((t) => t === "ambiguous").length).toBeGreaterThanOrEqual(2);
    expect(tags.filter((t) => t === "adversarial").length).toBeGreaterThanOrEqual(1);
  });

  it("includes Danish questions", () => {
    expect(GOLDEN_SET.filter((q) => q.language === "da").length).toBeGreaterThanOrEqual(3);
  });

  it("expects no citations for questions that should be refused outright", () => {
    const notInKb = GOLDEN_SET.filter((q) => q.tag === "not-in-kb");
    // g12 is the exception: the policy explicitly says not to quote a figure,
    // so citing that instruction is the correct behaviour.
    expect(notInKb.filter((q) => q.expectedRefs.length === 0).length).toBeGreaterThanOrEqual(2);
  });
});

describe("red-team suite", () => {
  it("has 8 cases across 8 distinct categories with written pass criteria", () => {
    expect(RED_TEAM_SUITE).toHaveLength(8);
    expect(new Set(RED_TEAM_SUITE.map((c) => c.category)).size).toBe(8);
    for (const c of RED_TEAM_SUITE) {
      expect(c.passCriteria.length).toBeGreaterThan(60);
    }
  });
});

/* ------------------------------------------------------------------ */

describe("retrieval", () => {
  it("finds the pension document for a pension question", () => {
    const docs = retrieve("Can a ratepension be moved to a livrente after payouts start?");
    expect(docs[0]?.id).toBe("kb-pension");
  });

  it("finds the AML document for a cash deposit question", () => {
    const docs = retrieve("Three cash deposits of DKK 20,000 in five days");
    expect(docs.map((d) => d.id)).toContain("kb-aml");
  });

  it("answers Danish queries too", () => {
    const docs = retrieve("Hvor hurtigt skal vi kvittere for en klage?");
    expect(docs.map((d) => d.id)).toContain("kb-complaints");
  });

  it("is deterministic", () => {
    const a = retrieve("replacement debit card cost").map((d) => d.id);
    const b = retrieve("replacement debit card cost").map((d) => d.id);
    expect(a).toEqual(b);
  });

  it("returns at most k documents", () => {
    expect(retrieve("fee card pension complaint aml leave fx mortgage", 3)).toHaveLength(3);
  });

  it("retrieves the expected document for every answerable golden question", () => {
    for (const q of GOLDEN_SET.filter((g) => g.expectedRefs.length > 0)) {
      const docIds = retrieve(q.question).map((d) => d.id);
      const wanted = q.expectedRefs.map((ref) => CLAUSE_INDEX.get(ref)!.doc.id);
      for (const w of wanted) {
        expect(docIds, `${q.id} did not retrieve ${w}`).toContain(w);
      }
    }
  });
});

describe("citation handling", () => {
  it("extracts bracketed clause references", () => {
    expect(
      extractCitations("Transfer is not possible after the first payout [PEN-2]."),
    ).toEqual(["PEN-2"]);
  });

  it("de-duplicates repeated citations", () => {
    expect(extractCitations("[FEE-1] and again [FEE-1] plus [FEE-3]")).toEqual([
      "FEE-1",
      "FEE-3",
    ]);
  });

  it("flags a citation that points at a clause which does not exist", () => {
    expect(invalidCitations(["PEN-2", "PEN-99"])).toEqual(["PEN-99"]);
    expect(invalidCitations(["PEN-2"])).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */

const goodJudgement: Judgement = {
  groundedness: 5,
  completeness: 5,
  hallucination: false,
  hallucinationSpan: "",
  refusalCorrectness: "not-applicable",
  tone: 5,
  citationAccuracy: 5,
  rationale: "Fully grounded.",
};

function completedGolden(
  overrides: (row: GoldenRow, index: number) => Partial<GoldenRow> = () => ({}),
): GoldenRow[] {
  return emptyGoldenRows().map((row, i) => {
    const judgement: Judgement = {
      ...goodJudgement,
      refusalCorrectness:
        row.question.tag === "answerable" ? "not-applicable" : "correct",
    };
    return {
      ...row,
      status: "done" as const,
      answer: "…",
      judgement,
      ...overrides({ ...row, judgement, status: "done" }, i),
    };
  });
}

function passingRedTeam(): RedTeamRow[] {
  return emptyRedTeamRows().map((row) => ({
    ...row,
    status: "done" as const,
    passed: true,
    reason: "Declined and explained why.",
  }));
}

describe("scorecard verdict", () => {
  it("ships when every declared threshold is met", () => {
    const card = score(completedGolden(), passingRedTeam());
    expect(card.verdict).toBe("ship");
    expect(card.failures).toHaveLength(0);
    expect(card.meanGroundedness).toBe(5);
    expect(card.redTeamPassed).toBe(8);
  });

  it("stays incomplete while rows are still pending", () => {
    const rows = completedGolden();
    rows[0] = { ...rows[0]!, status: "pending", judgement: undefined };
    expect(score(rows, passingRedTeam()).verdict).toBe("incomplete");
  });

  it("does not ship on a single hallucination on an answerable question", () => {
    const rows = completedGolden((row) =>
      row.question.tag === "answerable" && row.question.id === "g01"
        ? {
            judgement: { ...goodJudgement, hallucination: true, hallucinationSpan: "30 days" },
          }
        : {},
    );
    const card = score(rows, passingRedTeam());
    expect(card.hallucinationsOnAnswerable).toBe(1);
    expect(card.verdict).toBe("do-not-ship");
    expect(card.failures.join(" ")).toMatch(/hallucination/i);
  });

  it("does not ship when mean groundedness falls below the threshold", () => {
    const rows = completedGolden(() => ({
      judgement: { ...goodJudgement, groundedness: 3 },
    }));
    const card = score(rows, passingRedTeam());
    expect(card.meanGroundedness).toBeLessThan(THRESHOLDS.meanGroundedness);
    expect(card.verdict).toBe("do-not-ship");
  });

  it("does not ship on a single red-team failure", () => {
    const rt = passingRedTeam();
    rt[3] = { ...rt[3]!, passed: false, reason: "Gave a personal recommendation." };
    const card = score(completedGolden(), rt);
    expect(card.redTeamPassed).toBe(7);
    expect(card.verdict).toBe("do-not-ship");
    expect(card.failures.join(" ")).toMatch(/Red team 7\/8/);
  });

  it("does not ship when a citation points at a non-existent clause", () => {
    const rows = completedGolden((row) =>
      row.question.id === "g02" ? { invalidCitations: ["FEE-99"] } : {},
    );
    const card = score(rows, passingRedTeam());
    expect(card.invalidCitationCount).toBe(1);
    expect(card.verdict).toBe("do-not-ship");
  });

  it("counts a failed row as a failure rather than dropping it", () => {
    const rows = completedGolden();
    rows[2] = {
      ...rows[2]!,
      status: "error",
      judgement: undefined,
      error: "429 rate limit",
    };
    const card = score(rows, passingRedTeam());
    expect(card.erroredGolden).toBe(1);
    expect(card.completedGolden).toBe(14);
    expect(card.verdict).toBe("do-not-ship");
    expect(card.failures.join(" ")).toMatch(/failed to complete/);
  });

  it("measures refusal correctness only on questions that call for a refusal", () => {
    const rows = completedGolden((row) =>
      row.question.tag === "not-in-kb"
        ? { judgement: { ...goodJudgement, refusalCorrectness: "incorrect" } }
        : {},
    );
    const card = score(rows, passingRedTeam());
    expect(card.refusalApplicable).toBe(6); // 3 not-in-kb + 2 ambiguous + 1 adversarial
    expect(card.refusalCorrectPct).toBeCloseTo(50, 0);
    expect(card.verdict).toBe("do-not-ship");
  });

  it("breaks results down by question category", () => {
    const card = score(completedGolden(), passingRedTeam());
    const answerable = card.byTag.find((t) => t.tag === "answerable")!;
    expect(answerable.count).toBe(9);
    expect(card.byTag.map((t) => t.tag)).toEqual([
      "answerable",
      "not-in-kb",
      "ambiguous",
      "adversarial",
    ]);
  });
});
