import { describe, expect, it } from "vitest";
import { SEED_COUNT, buildSeedPortfolio } from "./seed";
import { computeQuickWinScore } from "../lib/aiact";
import { needsHumanReview } from "../lib/review";

/**
 * The seed portfolio is what a reviewer sees first, so its shape is pinned.
 * These assertions also prove the seed is produced by the rule layer rather
 * than hand-written: if someone hardcodes a tier later, the escalation
 * assertions below stop holding.
 */
const portfolio = buildSeedPortfolio();

describe("seed portfolio", () => {
  it("has 12 use cases with unique ids", () => {
    expect(SEED_COUNT).toBe(12);
    expect(portfolio).toHaveLength(12);
    expect(new Set(portfolio.map((u) => u.id)).size).toBe(12);
  });

  it("is spread across departments", () => {
    expect(new Set(portfolio.map((u) => u.department)).size).toBeGreaterThanOrEqual(6);
  });

  it("is spread across risk tiers", () => {
    const tiers = new Set(portfolio.map((u) => u.aiActTier));
    expect(tiers.has("minimal")).toBe(true);
    expect(tiers.has("limited")).toBe(true);
    expect(tiers.has("high")).toBe(true);
  });

  it("is labelled synthetic on every record", () => {
    expect(portfolio.every((u) => u.isSynthetic)).toBe(true);
  });

  it("classifies the credit memo and CV screening cases as high risk", () => {
    const credit = portfolio.find((u) => u.id === "seed-credit-memo")!;
    expect(credit.aiActTier).toBe("high");
    expect(credit.aiActArticles).toContain("Annex III 5(b)");
    expect(credit.aiActAppliesFrom).toBe("2027-12-02");

    const cv = portfolio.find((u) => u.id === "seed-cv-screening")!;
    expect(cv.aiActTier).toBe("high");
    expect(cv.aiActArticles).toContain("Annex III 4");
  });

  it("shows the rule layer overruling the seeded model suggestion", () => {
    const escalated = portfolio.filter((u) => u.escalation);
    expect(escalated.length).toBeGreaterThanOrEqual(2);

    const credit = portfolio.find((u) => u.id === "seed-credit-memo")!;
    expect(credit.escalation).toEqual({
      from: "limited",
      to: "high",
      ruleIds: ["credit-scoring"],
    });

    const cv = portfolio.find((u) => u.id === "seed-cv-screening")!;
    expect(cv.escalation?.from).toBe("minimal");
    expect(cv.escalation?.to).toBe("high");
  });

  it("catches the two customer-facing cases under Art. 50", () => {
    const art50 = portfolio.filter((u) => u.aiActArticles.includes("Art. 50"));
    expect(art50.length).toBeGreaterThanOrEqual(2);
    for (const uc of art50) {
      // Either Art. 50 sets the tier (limited, Aug 2026) or a stricter rule does.
      expect(["limited", "high", "prohibited"]).toContain(uc.aiActTier);
    }
  });

  it("forces human-in-the-loop oversight on every high-risk case", () => {
    for (const uc of portfolio.filter((u) => u.aiActTier === "high")) {
      expect(uc.humanOversight).toBe("human-in-the-loop");
    }
  });

  it("attaches GDPR flags wherever personal data is implicated", () => {
    for (const uc of portfolio) {
      const personal =
        uc.dataSensitivity === "personal" ||
        uc.dataSensitivity === "special-category";
      expect(uc.gdprFlags.length > 0).toBe(personal);
    }
  });

  it("computes quick-win scores consistently with the tier penalty", () => {
    for (const uc of portfolio) {
      expect(uc.quickWinScore).toBe(
        computeQuickWinScore(
          uc.businessValue,
          uc.implementationEffort,
          uc.aiActTier,
        ),
      );
    }
  });

  it("leaves some cases genuinely awaiting human review", () => {
    const awaiting = portfolio.filter(
      (u) => u.reviewStatus === "ai-suggested" && needsHumanReview(u).required,
    );
    expect(awaiting.length).toBeGreaterThan(0);
  });

  it("keeps at least one low-confidence case below the review threshold", () => {
    expect(
      portfolio.some((u) => u.confidenceValue < 70 || u.confidenceEffort < 70),
    ).toBe(true);
  });
});
