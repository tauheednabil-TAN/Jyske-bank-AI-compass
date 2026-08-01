import { describe, expect, it } from "vitest";
import { REVIEW_CONFIDENCE_THRESHOLD, isSettled, needsHumanReview } from "./review";
import type { UseCase } from "../types/domain";

/**
 * Direct coverage for the human-review threshold, previously only touched
 * indirectly through an assertion in seed.test.ts. Written to mirror
 * AiActClassifierTests.cs's ReviewReasons cases in dotnet/, so the two sides
 * can be read side by side.
 */

function useCase(overrides: Partial<UseCase> = {}): UseCase {
  return {
    id: "uc_test",
    titleDa: "Test",
    titleEn: "Test",
    rawDescription: "A benign internal use case.",
    submittedBy: "Test",
    department: "IT Operations",
    createdAt: new Date().toISOString(),
    businessValue: 3,
    implementationEffort: 3,
    confidenceValue: 90,
    confidenceEffort: 90,
    dataSensitivity: "internal",
    aiActTier: "minimal",
    aiActArticles: [],
    aiActAppliesFrom: "",
    aiActRationale: "",
    recommendedPattern: "retrieval-assistant",
    humanOversight: "human-on-the-loop",
    gdprFlags: [],
    dependencies: [],
    quickWinScore: 3,
    reviewStatus: "ai-suggested",
    auditTrail: [],
    problemRestatement: "",
    reasoning: "",
    estimatedHoursSavedPerMonth: 0,
    outputLanguage: "en",
    isSynthetic: false,
    ...overrides,
  };
}

describe("needsHumanReview", () => {
  it("requires no review for a confident, minimal-risk case", () => {
    const v = needsHumanReview(useCase());
    expect(v.required).toBe(false);
    expect(v.reasons).toHaveLength(0);
  });

  it("always requires review for a high-risk case, regardless of confidence", () => {
    const v = needsHumanReview(useCase({ aiActTier: "high", confidenceValue: 95, confidenceEffort: 95 }));
    expect(v.required).toBe(true);
    expect(v.reasons).toHaveLength(1);
    expect(v.reasons[0]).toMatch(/Annex III/);
  });

  it("always requires review for a prohibited case, with its own reason", () => {
    const v = needsHumanReview(useCase({ aiActTier: "prohibited", confidenceValue: 99, confidenceEffort: 99 }));
    expect(v.required).toBe(true);
    expect(v.reasons[0]).toMatch(/prohibited practice/);
  });

  it("requires review when business value confidence is below the threshold", () => {
    const v = needsHumanReview(useCase({ confidenceValue: REVIEW_CONFIDENCE_THRESHOLD - 5 }));
    expect(v.required).toBe(true);
    expect(v.reasons).toHaveLength(1);
    expect(v.reasons[0]).toMatch(/Business value confidence is 65%/);
  });

  it("requires review when implementation effort confidence is below the threshold", () => {
    const v = needsHumanReview(useCase({ confidenceEffort: REVIEW_CONFIDENCE_THRESHOLD - 1 }));
    expect(v.required).toBe(true);
    expect(v.reasons[0]).toMatch(/Implementation effort confidence is 69%/);
  });

  it("does not require review exactly at the threshold — the cut is strictly below it", () => {
    const v = needsHumanReview(
      useCase({ confidenceValue: REVIEW_CONFIDENCE_THRESHOLD, confidenceEffort: REVIEW_CONFIDENCE_THRESHOLD }),
    );
    expect(v.required).toBe(false);
  });

  it("requires review for special-category data even at high confidence and minimal risk", () => {
    const v = needsHumanReview(
      useCase({ dataSensitivity: "special-category", confidenceValue: 95, confidenceEffort: 95 }),
    );
    expect(v.required).toBe(true);
    expect(v.reasons[0]).toMatch(/GDPR Art\. 9/);
  });

  it("accumulates every applicable reason rather than stopping at the first", () => {
    const v = needsHumanReview(
      useCase({
        aiActTier: "high",
        confidenceValue: 40,
        confidenceEffort: 40,
        dataSensitivity: "special-category",
      }),
    );
    expect(v.reasons).toHaveLength(4);
  });
});

describe("isSettled", () => {
  it("is false while a human has not yet acted", () => {
    expect(isSettled(useCase({ reviewStatus: "ai-suggested" }))).toBe(false);
  });

  it("is true once reviewed or overridden", () => {
    expect(isSettled(useCase({ reviewStatus: "human-reviewed" }))).toBe(true);
    expect(isSettled(useCase({ reviewStatus: "human-overridden" }))).toBe(true);
  });
});
