import { callModelJson } from "./gemini";
import { MODEL_REASONING, PROMPT_VERSION } from "./models";
import {
  OVERSIGHT_LABELS,
  PATTERN_LABELS,
  TIER_LABELS,
  type UseCase,
} from "../types/domain";

/* ===========================================================================
 * The steering-committee memo.
 *
 * Division of labour, and it is deliberate: the model writes the argument —
 * recommendation, rationale, sequencing, the decision being asked for. It does
 * NOT write the regulatory section. Tier, citations and applies-from dates are
 * rendered directly from the stored classification, which came from the
 * deterministic layer.
 *
 * The reason is narrow and practical. A memo that goes to a steering committee
 * is the artefact most likely to be forwarded, quoted and acted on, which makes
 * it the worst possible place for a plausible-sounding wrong article number. So
 * the model is given the classifications as facts it may reference but never
 * restate, and the compliance table is assembled in TypeScript.
 * =========================================================================== */

export interface MemoSequencingStep {
  phase: string;
  timing: string;
  useCaseIds: string[];
  justification: string;
}

export interface SteeringMemo {
  title: string;
  /** Two or three sentences: what is being recommended, in the first breath. */
  recommendation: string;
  /** 2–4 short paragraphs of argument. */
  rationale: string[];
  /** What could go wrong and what is being done about it. */
  riskNarrative: string;
  sequencing: MemoSequencingStep[];
  /** The specific decisions the committee is being asked to take. */
  decisionsRequested: string[];
  /** What this recommendation deliberately excludes. */
  outOfScope: string;
  generatedAt: string;
  model: string;
  promptVersion: string;
  useCaseIds: string[];
}

const MEMO_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "recommendation",
    "rationale",
    "riskNarrative",
    "sequencing",
    "decisionsRequested",
    "outOfScope",
  ],
  properties: {
    title: {
      type: "string",
      description:
        "A specific title naming what is being decided. Not 'AI Use Case Recommendation'.",
    },
    recommendation: {
      type: "string",
      description:
        "Two or three sentences stating the recommendation up front, with the headline numbers.",
    },
    rationale: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: { type: "string" },
      description: "Short paragraphs. Each makes one argument and stops.",
    },
    riskNarrative: {
      type: "string",
      description:
        "3–5 sentences on the main risks and what is proposed about them. Refer to risk tiers by name only — never quote or restate an article number or a date.",
    },
    sequencing: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["phase", "timing", "useCaseIds", "justification"],
        properties: {
          phase: { type: "string", description: "e.g. 'Start now'." },
          timing: { type: "string", description: "e.g. 'Q3–Q4 2026'." },
          useCaseIds: {
            type: "array",
            items: { type: "string" },
            description: "Ids drawn only from the supplied list.",
          },
          justification: { type: "string" },
        },
      },
    },
    decisionsRequested: {
      type: "array",
      minItems: 2,
      maxItems: 4,
      items: { type: "string" },
      description:
        "Each item is a decision the committee can say yes or no to, with an owner or a budget where relevant.",
    },
    outOfScope: {
      type: "string",
      description:
        "One or two sentences on what this recommendation deliberately does not cover.",
    },
  },
};

const MEMO_SYSTEM_INSTRUCTION = `You write decision memos for the steering committee of a Danish retail bank. Your reader is a committee of executives who have fifteen minutes and will approve, reject or defer. They do not want a summary of the analysis; they want a recommendation they can act on.

HOUSE STYLE
- Lead with the recommendation. Never open with background.
- One page. Be ruthless: if a sentence does not change what the committee decides, cut it.
- Plain, concrete English. No "leverage", "synergies", "transformative", "journey", "unlock", "empower".
- Use the numbers you are given. Never invent a figure, a cost, a headcount or a date that is not in the input.
- Sequencing must be an argument about order, not a restatement of the scores. Say why this before that.
- Where the analysis is uncertain, say so in one clause and move on. A memo that hides its uncertainty is worse than one that states it.

REGULATION — A HARD RULE
- Each use case comes with a risk classification that was produced by a deterministic rule layer, not by you.
- You may refer to a use case as minimal, limited, high risk or prohibited. That is all.
- Do NOT write any article number, annex reference, regulation name or compliance date. Not one. The memo renders the full regulatory detail from the underlying records in a separate table; anything you write there would duplicate it at best and contradict it at worst.
- If a high-risk or prohibited use case is in the set, the memo must say what is being asked of the committee about it rather than passing over it.

OUTPUT
- Return only the JSON object described by the schema. No markdown fences, no commentary.
- Reference use cases by the exact id strings supplied to you.`;

function describeForPrompt(uc: UseCase): string {
  return [
    `id: ${uc.id}`,
    `title: ${uc.titleEn}`,
    `department: ${uc.department}`,
    `problem: ${uc.rawDescription.slice(0, 400)}`,
    `business value: ${uc.businessValue}/5 (confidence ${uc.confidenceValue}%)`,
    `implementation effort: ${uc.implementationEffort}/5 (confidence ${uc.confidenceEffort}%)`,
    `estimated hours saved per month: ${uc.estimatedHoursSavedPerMonth}`,
    `risk tier: ${TIER_LABELS[uc.aiActTier]}`,
    `recommended pattern: ${PATTERN_LABELS[uc.recommendedPattern]}`,
    `required human oversight: ${OVERSIGHT_LABELS[uc.humanOversight]}`,
    `review status: ${uc.reviewStatus}`,
    `quick-win score: ${uc.quickWinScore}`,
    uc.dependencies.length ? `dependencies: ${uc.dependencies.join("; ")}` : "",
    uc.escalation
      ? `note: the rule layer escalated this from ${uc.escalation.from} to ${uc.escalation.to}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateMemo(
  useCases: UseCase[],
  opts: { signal?: AbortSignal } = {},
): Promise<SteeringMemo> {
  if (useCases.length === 0) throw new Error("Select at least one use case.");

  const totalHours = useCases.reduce(
    (sum, uc) => sum + uc.estimatedHoursSavedPerMonth,
    0,
  );

  const input = [
    `You are writing about ${useCases.length} candidate use cases.`,
    `Combined estimated saving across them: ${totalHours} hours per month (model estimates, for ranking).`,
    "",
    useCases.map(describeForPrompt).join("\n\n---\n\n"),
  ].join("\n");

  const { value } = await callModelJson<Omit<
    SteeringMemo,
    "generatedAt" | "model" | "promptVersion" | "useCaseIds"
  >>({
    model: MODEL_REASONING,
    input,
    systemInstruction: MEMO_SYSTEM_INSTRUCTION,
    schema: MEMO_SCHEMA,
    thinkingLevel: "medium",
    signal: opts.signal,
  });

  const known = new Set(useCases.map((u) => u.id));

  return {
    title: value.title?.trim() || "AI use case recommendation",
    recommendation: value.recommendation?.trim() ?? "",
    rationale: (value.rationale ?? []).filter(
      (p): p is string => typeof p === "string" && p.trim().length > 0,
    ),
    riskNarrative: value.riskNarrative?.trim() ?? "",
    // Drop any id the model invented rather than rendering a dangling reference.
    sequencing: (value.sequencing ?? []).map((s) => ({
      phase: s.phase ?? "",
      timing: s.timing ?? "",
      justification: s.justification ?? "",
      useCaseIds: (s.useCaseIds ?? []).filter((id) => known.has(id)),
    })),
    decisionsRequested: (value.decisionsRequested ?? []).filter(
      (d): d is string => typeof d === "string" && d.trim().length > 0,
    ),
    outOfScope: value.outOfScope?.trim() ?? "",
    generatedAt: new Date().toISOString(),
    model: MODEL_REASONING,
    promptVersion: PROMPT_VERSION,
    useCaseIds: useCases.map((u) => u.id),
  };
}
