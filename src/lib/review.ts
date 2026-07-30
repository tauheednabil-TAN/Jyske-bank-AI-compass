import type { UseCase } from "../types/domain";

/**
 * When a machine judgement has to be looked at by a person.
 *
 * Declared as a constant with a stated rule rather than scattered `< 70` checks,
 * because the threshold is a policy decision, not an implementation detail — and
 * a policy nobody can point at is not a policy.
 */
export const REVIEW_CONFIDENCE_THRESHOLD = 70;

export interface ReviewVerdict {
  required: boolean;
  reasons: string[];
}

export function needsHumanReview(uc: UseCase): ReviewVerdict {
  const reasons: string[] = [];

  if (uc.aiActTier === "prohibited") {
    reasons.push(
      "The deterministic rule layer matched a prohibited practice. This cannot proceed on a model's say-so.",
    );
  } else if (uc.aiActTier === "high") {
    reasons.push(
      "Classified high risk. Annex III obligations and an accountable owner have to be confirmed by a person.",
    );
  }

  if (uc.confidenceValue < REVIEW_CONFIDENCE_THRESHOLD) {
    reasons.push(
      `Business value confidence is ${uc.confidenceValue}%, below the ${REVIEW_CONFIDENCE_THRESHOLD}% threshold.`,
    );
  }
  if (uc.confidenceEffort < REVIEW_CONFIDENCE_THRESHOLD) {
    reasons.push(
      `Implementation effort confidence is ${uc.confidenceEffort}%, below the ${REVIEW_CONFIDENCE_THRESHOLD}% threshold.`,
    );
  }

  if (uc.dataSensitivity === "special-category") {
    reasons.push(
      "Special-category personal data is implicated, so the GDPR Art. 9 analysis has to be settled first.",
    );
  }

  return { required: reasons.length > 0, reasons };
}

/** True when a person has signed off, whatever the model originally said. */
export function isSettled(uc: UseCase): boolean {
  return uc.reviewStatus !== "ai-suggested";
}
