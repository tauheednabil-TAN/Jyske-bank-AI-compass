/**
 * The AI Compass domain model.
 *
 * One rule governs everything here: a value produced by a model is never stored
 * as a bare fact. It always travels with a confidence, a rationale and an audit
 * trail, so that any figure on screen can be traced back to what produced it and
 * overridden by a human who leaves a reason.
 */

export const DEPARTMENTS = [
  "Retail Banking",
  "Corporate Banking",
  "Wealth Management",
  "Credit",
  "Compliance & Risk",
  "HR",
  "IT Operations",
  "Marketing",
  "Legal",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

/** Output language for generated text. UI chrome language is separate. */
export type OutputLanguage = "da" | "en";

export type DataSensitivity =
  | "public"
  | "internal"
  | "confidential"
  | "personal"
  | "special-category";

/** EU AI Act risk tiers, ordered. See lib/aiact.ts for the ordering helper. */
export type AiActTier = "minimal" | "limited" | "high" | "prohibited";

export type RecommendedPattern =
  | "retrieval-assistant"
  | "draft-generation"
  | "classification"
  | "extraction"
  | "agentic-workflow"
  | "not-suitable-for-ai";

export type HumanOversight =
  | "human-in-the-loop"
  | "human-on-the-loop"
  | "human-in-command";

export type ReviewStatus = "ai-suggested" | "human-reviewed" | "human-overridden";

export interface AuditEntry {
  /** ISO 8601 timestamp. */
  timestamp: string;
  actor: "ai" | "human";
  /** Short imperative description, e.g. "Triage assessment generated". */
  action: string;
  /** Model id, when the actor was a model. */
  model?: string;
  /** Prompt version, when the actor was a model. See lib/models.ts. */
  promptVersion?: string;
  before?: string;
  after?: string;
}

/** Recorded whenever the deterministic rule layer overruled the model. */
export interface EscalationRecord {
  from: AiActTier;
  to: AiActTier;
  /** Ids of the rules in lib/aiact.ts that fired. */
  ruleIds: string[];
}

export interface UseCase {
  id: string;
  titleDa: string;
  titleEn: string;
  rawDescription: string;
  submittedBy: string;
  department: Department;
  /** ISO 8601. */
  createdAt: string;

  /** 1–5. Model estimate for ranking, not a budgeting figure. */
  businessValue: number;
  /** 1–5, where 5 is hardest. */
  implementationEffort: number;
  /** 0–100. Below 70 forces the "human review required" banner. */
  confidenceValue: number;
  confidenceEffort: number;

  dataSensitivity: DataSensitivity;

  aiActTier: AiActTier;
  /** e.g. ["Annex III 5(b)", "Art. 14"]. Never invented — see lib/aiact.ts. */
  aiActArticles: string[];
  /** ISO date the obligations for this tier start to bind. "" if none. */
  aiActAppliesFrom: string;
  aiActRationale: string;

  recommendedPattern: RecommendedPattern;
  humanOversight: HumanOversight;
  gdprFlags: string[];
  dependencies: string[];

  /** (businessValue * 2) - implementationEffort - riskPenalty. */
  quickWinScore: number;

  reviewStatus: ReviewStatus;
  overrideReason?: string;
  auditTrail: AuditEntry[];

  /* ---- Presentation fields the assessment produces alongside the above ---- */

  /** One-sentence restatement of the problem, in the chosen output language. */
  problemRestatement: string;
  /** The "Why this assessment" trace shown behind the ⓘ affordances. */
  reasoning: string;
  /** Model estimate, used only for the portfolio aggregate. */
  estimatedHoursSavedPerMonth: number;
  outputLanguage: OutputLanguage;
  /** Present when the deterministic layer escalated the model's suggestion. */
  escalation?: EscalationRecord;
  /** True for the 12 pre-assessed demo records in data/seed.ts. */
  isSynthetic: boolean;
}

/** The subset of UseCase a human is allowed to override in the UI. */
export type OverridableField =
  | "businessValue"
  | "implementationEffort"
  | "dataSensitivity"
  | "aiActTier"
  | "recommendedPattern"
  | "humanOversight";

export const PATTERN_LABELS: Record<RecommendedPattern, string> = {
  "retrieval-assistant": "Retrieval assistant",
  "draft-generation": "Draft generation",
  classification: "Classification",
  extraction: "Extraction",
  "agentic-workflow": "Agentic workflow",
  "not-suitable-for-ai": "Not suitable for AI",
};

export const OVERSIGHT_LABELS: Record<HumanOversight, string> = {
  "human-in-the-loop": "Human in the loop",
  "human-on-the-loop": "Human on the loop",
  "human-in-command": "Human in command",
};

export const SENSITIVITY_LABELS: Record<DataSensitivity, string> = {
  public: "Public",
  internal: "Internal",
  confidential: "Confidential",
  personal: "Personal data",
  "special-category": "Special category",
};

export const TIER_LABELS: Record<AiActTier, string> = {
  minimal: "Minimal risk",
  limited: "Limited risk",
  high: "High risk",
  prohibited: "Prohibited",
};
