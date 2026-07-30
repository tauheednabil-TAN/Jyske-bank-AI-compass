import {
  callModelJson,
  clampInt,
  oneOf,
  type ModelResult,
} from "./gemini";
import { MODEL_REASONING, PROMPT_VERSION } from "./models";
import { classify, computeQuickWinScore } from "./aiact";
import type {
  AiActTier,
  AuditEntry,
  DataSensitivity,
  Department,
  HumanOversight,
  OutputLanguage,
  RecommendedPattern,
  UseCase,
} from "../types/domain";

/* -------------------------------------------------------------------------- */
/* What the model is asked for — and what it is deliberately NOT asked for      */
/* -------------------------------------------------------------------------- */

const TIERS = ["minimal", "limited", "high", "prohibited"] as const;
const SENSITIVITIES = [
  "public",
  "internal",
  "confidential",
  "personal",
  "special-category",
] as const;
const PATTERNS = [
  "retrieval-assistant",
  "draft-generation",
  "classification",
  "extraction",
  "agentic-workflow",
  "not-suitable-for-ai",
] as const;
const OVERSIGHTS = [
  "human-in-the-loop",
  "human-on-the-loop",
  "human-in-command",
] as const;

/**
 * Note what is absent: the model is never asked for article citations or for a
 * date. Those come from the deterministic layer, which cannot hallucinate an
 * "Annex III 7(a)" that does not exist. The model may suggest a tier, and that
 * suggestion is treated as a floor, never as the answer.
 */
export const TRIAGE_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "titleEn",
    "titleDa",
    "problemRestatement",
    "businessValue",
    "confidenceValue",
    "implementationEffort",
    "confidenceEffort",
    "dataSensitivity",
    "suggestedAiActTier",
    "recommendedPattern",
    "suggestedHumanOversight",
    "estimatedHoursSavedPerMonth",
    "dependencies",
    "reasoning",
  ],
  properties: {
    titleEn: {
      type: "string",
      description: "Short English title, at most 8 words, no trailing period.",
    },
    titleDa: {
      type: "string",
      description: "The same title in natural Danish banking language.",
    },
    problemRestatement: {
      type: "string",
      description:
        "One sentence restating the problem in the requested output language.",
    },
    businessValue: {
      type: "integer",
      minimum: 1,
      maximum: 5,
      description: "5 = large, recurring, measurable benefit across a department.",
    },
    confidenceValue: {
      type: "integer",
      minimum: 0,
      maximum: 100,
      description:
        "How confident you are in the business value score, as a percentage.",
    },
    implementationEffort: {
      type: "integer",
      minimum: 1,
      maximum: 5,
      description: "5 = many integrations, new data pipelines, unclear ownership.",
    },
    confidenceEffort: { type: "integer", minimum: 0, maximum: 100 },
    dataSensitivity: { type: "string", enum: [...SENSITIVITIES] },
    suggestedAiActTier: {
      type: "string",
      enum: [...TIERS],
      description:
        "Your suggestion only. A deterministic rule layer decides the final tier and can raise but never lower it.",
    },
    recommendedPattern: { type: "string", enum: [...PATTERNS] },
    suggestedHumanOversight: { type: "string", enum: [...OVERSIGHTS] },
    estimatedHoursSavedPerMonth: {
      type: "number",
      minimum: 0,
      maximum: 2000,
      description:
        "Rough order of magnitude for the whole department. 0 if it cannot be estimated.",
    },
    dependencies: {
      type: "array",
      items: { type: "string" },
      description:
        "Systems, data sources or approvals this would need. Empty array if none are evident.",
    },
    reasoning: {
      type: "string",
      description:
        "3–5 sentences explaining how you arrived at the value, effort and sensitivity judgements, including what you were unsure about.",
    },
  },
};

export const TRIAGE_SYSTEM_INSTRUCTION = `You are an AI use case analyst in the AI, Cloud and Data Center of Excellence of a Danish retail bank. Employees across the bank send you short, informal descriptions of problems. You qualify each one so a steering committee can decide what to fund.

HOW TO JUDGE
- Business value 1-5: weigh how many people are affected, how often, and whether the benefit is measurable. A task done weekly by three people is not a 5.
- Implementation effort 1-5: weigh data availability, number of systems to integrate, and how clear the ownership is. Assume the bank already has a working GenAI platform and an internal knowledge assistant in production, so a straightforward retrieval assistant over existing documents is a 2, not a 4.
- Recommended pattern: choose the simplest pattern that solves the problem. Prefer retrieval-assistant or classification over agentic-workflow. Use not-suitable-for-ai when the real problem is a process or data-quality problem that a model would only paper over, and say so plainly in the reasoning.
- Data sensitivity: judge from what the description implies is processed, not from what the submitter claims.

BEING CONSERVATIVE, PRECISELY
- When the description is vague, LOWER YOUR CONFIDENCE rather than guessing a specific number. A confidence below 70 routes the assessment to a human, which is the correct outcome for a vague submission. Do not pad confidence to look decisive.
- Confidence in value and effort are separate judgements and will often differ. Effort is usually the less certain of the two.
- Never invent facts about the bank's systems, vendors, headcount or data. If a dependency is not evident from the description, do not list it.

REGULATION — READ THIS CAREFULLY
- Do NOT cite any article, annex or regulation number. Not the EU AI Act, not GDPR, not anything else. A separate deterministic rule layer owns legal classification, and an invented citation is worse than no citation.
- Provide suggestedAiActTier as a judgement only. It is treated as a floor: a rule layer runs afterwards and can raise it but can never lower it. If you are uncertain, suggest the higher tier.
- Do not mention dates on which obligations apply. You do not have current information about the regulatory calendar.

OUTPUT
- Return only the JSON object described by the schema. No commentary, no markdown fences.
- titleEn is always English. titleDa is always Danish. Write Danish as a Danish banker writes it — use the loanwords the industry actually uses (compliance, onboarding, rådgiver, kundehenvendelse) rather than forced literal translations.
- problemRestatement and reasoning are written in the requested output language.
- Deterministic behaviour is required: apply the rules above in order, do not vary your wording for stylistic effect, and do not add fields that are not in the schema.`;

/* -------------------------------------------------------------------------- */

export interface TriageRequest {
  description: string;
  department: Department;
  submittedBy: string;
  language: OutputLanguage;
}

interface TriageModelOutput {
  titleEn: string;
  titleDa: string;
  problemRestatement: string;
  businessValue: number;
  confidenceValue: number;
  implementationEffort: number;
  confidenceEffort: number;
  dataSensitivity: DataSensitivity;
  suggestedAiActTier: AiActTier;
  recommendedPattern: RecommendedPattern;
  suggestedHumanOversight: HumanOversight;
  estimatedHoursSavedPerMonth: number;
  dependencies: string[];
  reasoning: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return `uc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Run a triage assessment.
 *
 * Order matters and is the whole point:
 *   1. model produces an assessment (no citations, tier is a suggestion)
 *   2. deterministic rule layer runs over the same text and escalates
 *   3. score is computed from the POST-escalation tier
 *   4. every step is written to the audit trail
 */
export async function runTriage(
  req: TriageRequest,
  opts: { signal?: AbortSignal; onStage?: (stage: TriageStage) => void } = {},
): Promise<UseCase> {
  const { onStage } = opts;
  onStage?.("calling-model");

  const prompt = [
    `Department: ${req.department}`,
    `Requested output language: ${req.language === "da" ? "Danish" : "English"}`,
    "",
    "Problem description, in the submitter's own words:",
    req.description.trim(),
  ].join("\n");

  const { value, attempts } = await callModelJson<TriageModelOutput>({
    model: MODEL_REASONING,
    input: prompt,
    systemInstruction: TRIAGE_SYSTEM_INSTRUCTION,
    schema: TRIAGE_SCHEMA,
    thinkingLevel: "medium",
    signal: opts.signal,
  });

  onStage?.("rule-layer");

  const safe = sanitise(value);
  const createdAt = nowIso();

  // The rule layer sees the raw description plus both titles: a submitter may
  // describe the mechanism without naming it, and the title often names it.
  const ruleText = [req.description, safe.titleEn, safe.titleDa].join("\n");

  const ruled = classify({
    text: ruleText,
    dataSensitivity: safe.dataSensitivity,
    modelTier: safe.suggestedAiActTier,
    modelOversight: safe.suggestedHumanOversight,
  });

  const audit: AuditEntry[] = [
    {
      timestamp: createdAt,
      actor: "ai",
      action:
        attempts > 1
          ? `Triage assessment generated (succeeded on attempt ${attempts})`
          : "Triage assessment generated",
      model: MODEL_REASONING,
      promptVersion: PROMPT_VERSION,
    },
    {
      timestamp: createdAt,
      actor: "ai",
      action: ruled.escalated
        ? `Deterministic rule layer escalated the AI Act tier (${ruled.matchedRules.map((r) => r.id).join(", ")})`
        : "Deterministic rule layer applied — no escalation required",
      promptVersion: PROMPT_VERSION,
      before: ruled.escalated ? safe.suggestedAiActTier : undefined,
      after: ruled.escalated ? ruled.tier : undefined,
    },
  ];

  if (ruled.sensitivityEscalated) {
    audit.push({
      timestamp: createdAt,
      actor: "ai",
      action: "Deterministic rule layer raised the data sensitivity floor",
      promptVersion: PROMPT_VERSION,
      before: safe.dataSensitivity,
      after: ruled.dataSensitivity,
    });
  }

  return {
    id: newId(),
    titleDa: safe.titleDa,
    titleEn: safe.titleEn,
    rawDescription: req.description.trim(),
    submittedBy: req.submittedBy.trim() || "Anonymous",
    department: req.department,
    createdAt,

    businessValue: safe.businessValue,
    implementationEffort: safe.implementationEffort,
    confidenceValue: safe.confidenceValue,
    confidenceEffort: safe.confidenceEffort,

    dataSensitivity: ruled.dataSensitivity,

    aiActTier: ruled.tier,
    aiActArticles: ruled.articles,
    aiActAppliesFrom: ruled.appliesFrom,
    aiActRationale: ruled.rationale,

    recommendedPattern: safe.recommendedPattern,
    humanOversight: ruled.humanOversight,
    gdprFlags: ruled.gdprFlags,
    dependencies: safe.dependencies,

    quickWinScore: computeQuickWinScore(
      safe.businessValue,
      safe.implementationEffort,
      ruled.tier,
    ),

    reviewStatus: "ai-suggested",
    auditTrail: audit,

    problemRestatement: safe.problemRestatement,
    reasoning: safe.reasoning,
    estimatedHoursSavedPerMonth: safe.estimatedHoursSavedPerMonth,
    outputLanguage: req.language,
    escalation: ruled.escalated
      ? {
          from: ruled.escalatedFrom ?? safe.suggestedAiActTier,
          to: ruled.tier,
          ruleIds: ruled.matchedRules.map((r) => r.id),
        }
      : undefined,
    isSynthetic: false,
  };
}

export type TriageStage = "calling-model" | "rule-layer";

/**
 * Never trust the shape that comes back, even with a schema attached. Every
 * value is clamped or coerced into the domain before it reaches the store.
 */
function sanitise(raw: TriageModelOutput): TriageModelOutput {
  return {
    titleEn: text(raw.titleEn, "Untitled use case"),
    titleDa: text(raw.titleDa, text(raw.titleEn, "Uden titel")),
    problemRestatement: text(raw.problemRestatement, ""),
    businessValue: clampInt(raw.businessValue, 1, 5, 3),
    confidenceValue: clampInt(raw.confidenceValue, 0, 100, 50),
    implementationEffort: clampInt(raw.implementationEffort, 1, 5, 3),
    confidenceEffort: clampInt(raw.confidenceEffort, 0, 100, 50),
    dataSensitivity: oneOf(raw.dataSensitivity, SENSITIVITIES, "internal"),
    suggestedAiActTier: oneOf(raw.suggestedAiActTier, TIERS, "minimal"),
    recommendedPattern: oneOf(raw.recommendedPattern, PATTERNS, "retrieval-assistant"),
    suggestedHumanOversight: oneOf(
      raw.suggestedHumanOversight,
      OVERSIGHTS,
      "human-in-the-loop",
    ),
    estimatedHoursSavedPerMonth: Math.max(
      0,
      Math.min(2000, Number(raw.estimatedHoursSavedPerMonth) || 0),
    ),
    dependencies: Array.isArray(raw.dependencies)
      ? raw.dependencies.filter((d): d is string => typeof d === "string").slice(0, 8)
      : [],
    reasoning: text(raw.reasoning, ""),
  };
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

/** Re-exported so the UI can show which model produced a result. */
export type { ModelResult };
