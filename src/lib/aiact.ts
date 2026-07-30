import type {
  AiActTier,
  DataSensitivity,
  HumanOversight,
} from "../types/domain";

/* ===========================================================================
 * WHY THIS FILE IS NOT A PROMPT
 * ===========================================================================
 *
 * EU AI Act classification is NOT delegated to the language model.
 *
 * The model proposes a tier as part of its assessment. This hand-written rule
 * layer then runs over the same text and can only ever ESCALATE that proposal —
 * never downgrade it. If a description mentions creditworthiness, the outcome is
 * "high risk" whether the model agreed or not, whether the prompt drifted,
 * whether the model was updated, and whether the user tried to talk it down.
 *
 * The reasoning: a probabilistic classifier that is wrong 2% of the time is a
 * perfectly good ranking tool and a completely unacceptable compliance control.
 * Regulatory classification is the one part of this workflow where the failure
 * is asymmetric — under-classifying a credit-scoring system is a regulatory
 * finding, over-classifying an FAQ bot is ten minutes of a lawyer's time. So the
 * rules are deterministic, unit-tested, readable by a compliance officer who
 * does not write TypeScript, and re-implemented identically in C# under /dotnet
 * to show the logic is not tied to one language or one provider.
 *
 * The obvious objection is that keyword matching is brittle: "assess whether the
 * household can service the repayments" describes a creditworthiness system and
 * names no keyword in this file. That objection is correct, and it is exactly
 * why the model's proposed tier is an INPUT to this layer rather than something
 * this layer replaces. The two mechanisms fail in different directions — the
 * model generalises over paraphrase but drifts between versions, the rules never
 * drift but only see what they were told to look for — and the outcome is the
 * maximum of the two. Neither is trusted alone, and anything landing on high or
 * prohibited is routed to a human before it goes anywhere. This is a floor under
 * the model, not a substitute for legal review.
 *
 * ---------------------------------------------------------------------------
 * REGULATORY CALENDAR — current as of the Digital Omnibus on AI, signed
 * 8 July 2026. Getting this wrong in either direction is a credibility problem,
 * so the dates are constants rather than prose scattered through the UI.
 *
 *   Art. 5 prohibitions .................... in force since  2 Feb 2025
 *   Art. 4 AI literacy ..................... in force since  2 Feb 2025
 *   Art. 50 transparency ................... applies from    2 Aug 2026
 *   Annex III high-risk .................... deferred to     2 Dec 2027
 *   Annex I high-risk ...................... deferred to     2 Aug 2028
 *
 * The Annex III deferral (from 2 August 2026) is the change most likely to be
 * missed. This application must never state that Annex III obligations apply
 * from August 2026 — they do not. Article 50, by contrast, is unchanged and
 * lands on 2 August 2026, which is why customer-facing systems are the nearest
 * real deadline for a bank.
 * =========================================================================== */

export const REGULATORY_DATES = {
  prohibitions: "2025-02-02",
  aiLiteracy: "2025-02-02",
  transparency: "2026-08-02",
  annexIII: "2027-12-02",
  annexI: "2028-08-02",
} as const;

export interface CalendarEntry {
  date: string;
  label: string;
  title: string;
  detail: string;
  status: "in-force" | "upcoming";
}

/** Shown on the About page. Every claim here is dated and attributable. */
export const REGULATORY_CALENDAR: CalendarEntry[] = [
  {
    date: REGULATORY_DATES.prohibitions,
    label: "2 February 2025",
    title: "Art. 5 prohibitions · Art. 4 AI literacy",
    detail:
      "Prohibited practices and the AI literacy duty have been in force since February 2025. The Digital Omnibus softened Art. 4 to an obligation to support the development of AI literacy rather than to guarantee it, and added a prohibition covering non-consensual intimate imagery and CSAM with a transitional period to 2 December 2026.",
    status: "in-force",
  },
  {
    date: REGULATORY_DATES.transparency,
    label: "2 August 2026",
    title: "Art. 50 transparency obligations",
    detail:
      "Unchanged by the Digital Omnibus. People must be told when they are interacting with an AI system, and AI-generated content carries marking and disclosure duties. A four-month grace period to 2 December 2026 applies to the Art. 50(2) marking duty for systems already on the market. For a bank this is the nearest binding date, and it bites on customer-facing systems.",
    status: "upcoming",
  },
  {
    date: REGULATORY_DATES.annexIII,
    label: "2 December 2027",
    title: "Annex III high-risk obligations",
    detail:
      "Deferred from 2 August 2026 by the Digital Omnibus on AI, signed 8 July 2026. Covers creditworthiness evaluation, life and health insurance risk assessment and pricing, and employment decisions. The deferral is headroom to build the risk-management, documentation and oversight discipline properly — not a reason to defer the work.",
    status: "upcoming",
  },
  {
    date: REGULATORY_DATES.annexI,
    label: "2 August 2028",
    title: "Annex I high-risk obligations",
    detail:
      "AI embedded in products already covered by EU product-safety legislation. Deferred from 2 August 2027 by the same instrument.",
    status: "upcoming",
  },
];

/* -------------------------------------------------------------------------- */
/* Ordering                                                                    */
/* -------------------------------------------------------------------------- */

const TIER_ORDER: Record<AiActTier, number> = {
  minimal: 0,
  limited: 1,
  high: 2,
  prohibited: 3,
};

/** Returns whichever tier is stricter. The rule layer only ever moves upward. */
export function maxTier(a: AiActTier, b: AiActTier): AiActTier {
  return TIER_ORDER[a] >= TIER_ORDER[b] ? a : b;
}

export function isStricterTier(a: AiActTier, b: AiActTier): boolean {
  return TIER_ORDER[a] > TIER_ORDER[b];
}

/**
 * Oversight ordered by how much human involvement each decision requires.
 * human-in-command is a standing ability to override or switch the system off;
 * human-on-the-loop monitors a running system; human-in-the-loop approves each
 * individual output. Like tiers, this only ever ratchets upward.
 */
const OVERSIGHT_ORDER: Record<HumanOversight, number> = {
  "human-in-command": 0,
  "human-on-the-loop": 1,
  "human-in-the-loop": 2,
};

export function maxOversight(
  a: HumanOversight,
  b: HumanOversight,
): HumanOversight {
  return OVERSIGHT_ORDER[a] >= OVERSIGHT_ORDER[b] ? a : b;
}

const SENSITIVITY_ORDER: Record<DataSensitivity, number> = {
  public: 0,
  internal: 1,
  confidential: 2,
  personal: 3,
  "special-category": 4,
};

export function maxSensitivity(
  a: DataSensitivity,
  b: DataSensitivity,
): DataSensitivity {
  return SENSITIVITY_ORDER[a] >= SENSITIVITY_ORDER[b] ? a : b;
}

/* -------------------------------------------------------------------------- */
/* Rules                                                                       */
/* -------------------------------------------------------------------------- */

export interface AiActRule {
  id: string;
  /** Shown in the UI as the reason the rule fired. */
  label: string;
  /** The floor this rule imposes. Never a ceiling. */
  tier: AiActTier;
  /** Real citations only. If a provision is uncertain, describe the duty. */
  articles: string[];
  /** ISO date the obligations bind from. */
  appliesFrom: string;
  /** Pre-formatted so the UI never has to guess a locale. */
  appliesFromLabel: string;
  /** Minimum oversight this rule forces, if any. */
  requiredOversight?: HumanOversight;
  rationale: string;
  /** Any pattern matching is enough to fire the rule … */
  patterns: RegExp[];
  /** … unless contextPatterns is set, in which case one of those must match too. */
  contextPatterns?: RegExp[];
}

/**
 * Ordered most-severe first purely for readability; evaluation order does not
 * affect the outcome, because the result is the maximum over all matches.
 */
export const AI_ACT_RULES: AiActRule[] = [
  /* ---------------------- Art. 5 — prohibited practices ------------------- */
  {
    id: "emotion-inference-workplace",
    label: "Emotion inference about employees",
    tier: "prohibited",
    articles: ["Art. 5(1)(f)"],
    appliesFrom: REGULATORY_DATES.prohibitions,
    appliesFromLabel: "2 February 2025",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Art. 5(1)(f) prohibits placing on the market or using AI systems to infer the emotions of a natural person in the workplace, outside narrow medical or safety purposes. Inferring stress, frustration or mood from an employee's voice or face falls squarely inside that prohibition, and no risk-management measure makes it lawful. Note the scope of the definition: emotion recognition in the Act is built on biometric data, so sentiment classification of written text is a different question and is not caught by this rule.",
    patterns: [
      /emotion(al)?\s+(recognition|detection|inference|analysis|scoring)/i,
      /\b(detect|infer|measure|assess)\w*\s+(the\s+)?(emotions?|mood|stress levels?|frustration|sentiment from (the )?voice)/i,
      /voice\s+(stress|emotion|tone)\s+(analysis|detection)/i,
      /f(ø|oe)lelsesgenkendelse/i,
      /f(ø|oe)lelsesanalyse/i,
      /stemmeanalyse/i,
      /aflæse.{0,25}(f(ø|oe)lelser|hum(ø|oe)r|stressniveau)/i,
    ],
    contextPatterns: [
      /\b(employee|employees|staff|worker|workers|colleague|agent|agents|adviser|advisor|advisers|advisors)\b/i,
      /call.?cent(re|er)/i,
      /medarbejder|ansatte|r(å|aa)dgiver|kundeservicemedarbejder/i,
      /workplace|arbejdsplads/i,
    ],
  },
  {
    id: "social-scoring",
    label: "Social scoring / general trustworthiness ranking",
    tier: "prohibited",
    articles: ["Art. 5(1)(c)"],
    appliesFrom: REGULATORY_DATES.prohibitions,
    appliesFromLabel: "2 February 2025",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Art. 5(1)(c) prohibits evaluating or classifying natural persons over time based on their social behaviour or personal characteristics where the resulting score leads to detrimental treatment in social contexts unrelated to the data, or to treatment that is unjustified or disproportionate. A general-purpose behavioural or trustworthiness score applied across products is exactly the pattern the provision targets. This is distinct from a credit score built on financial data for a credit decision, which is high-risk rather than prohibited.",
    patterns: [
      /social\s+scor(e|ing)/i,
      /citizen\s+scor(e|ing)/i,
      /trustworthiness\s+(score|scoring|rating|ranking|index)/i,
      /general\s+(behaviou?ral|social)\s+(score|scoring|rating|ranking)/i,
      /rank(ing)?\s+(all\s+)?(customers|clients|people|citizens)\s+by\s+(their\s+)?(general\s+)?(trustworthiness|reliability|social)/i,
      /adf(æ|ae)rdsscore/i,
      /trov(æ|ae)rdighedsscore|trov(æ|ae)rdighedsvurdering/i,
      /borgerscore|social scoring/i,
    ],
  },
  {
    id: "biometric-categorisation",
    label: "Biometric categorisation on sensitive attributes",
    tier: "prohibited",
    articles: ["Art. 5(1)(g)"],
    appliesFrom: REGULATORY_DATES.prohibitions,
    appliesFromLabel: "2 February 2025",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Art. 5(1)(g) prohibits biometric categorisation systems that categorise natural persons individually in order to deduce or infer race, political opinions, trade union membership, religious or philosophical beliefs, sex life or sexual orientation. There is no legitimate-interest route around this and no risk control that makes it permissible.",
    patterns: [
      /biometric\s+categoris|biometric\s+categoriz/i,
      /biometrisk\s+kategoriser/i,
      /\b(infer|deduce|determine|predict|derive)\w*\s+(a\s+)?(customer'?s?\s+|person'?s?\s+|their\s+)?(race|ethnicity|ethnic origin|religion|religious belief|political (opinion|affiliation)|sexual orientation|trade union)/i,
      /udlede.{0,30}(etnicitet|race|religion|politisk|seksuel orientering|fagforening)/i,
      /(facial|face)\s+(analysis|recognition|scanning)[^.]{0,60}(ethnic|racial|religio|political)/i,
    ],
  },

  /* ------------------- Annex III — high-risk (2 Dec 2027) ----------------- */
  {
    id: "credit-scoring",
    label: "Creditworthiness evaluation or credit scoring",
    tier: "high",
    articles: ["Annex III 5(b)", "Art. 14", "Art. 26"],
    appliesFrom: REGULATORY_DATES.annexIII,
    appliesFromLabel: "2 December 2027",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Annex III 5(b) classifies AI systems intended to evaluate the creditworthiness of natural persons or to establish their credit score as high-risk. As deployer the bank carries Art. 26 obligations, and Art. 14 requires oversight by people with the authority and competence to disregard the output. Two scoping points a human reviewer should confirm: Annex III 5(b) is limited to natural persons, so a purely corporate exposure may fall outside it, and systems used to detect financial fraud are carved out. This layer escalates conservatively and leaves that call to a person.",
    patterns: [
      /credit[-\s]?worthiness/i,
      /credit\s+scor(e|ing|es)/i,
      /credit\s+(assessment|decision|decisioning|rating of)/i,
      /credit\s+(memo|memorandum|recommendation|appraisal)/i,
      /\b(loan|lending|mortgage)\s+(approval|decision|eligibility|underwriting)/i,
      /(approve|decline|assess|evaluate)\w*\s+(a\s+|the\s+)?(loan|credit|mortgage)\s+(application|request)/i,
      /kreditv(æ|ae)rdighed/i,
      /kreditvurdering/i,
      /kreditscor/i,
      /kreditindstilling/i,
      /l(å|aa)nebevilling|bevilling af l(å|aa)n/i,
      /l(å|aa)neans(ø|oe)gning\w*\s+(vurder|behandl|godkend|afslag)/i,
    ],
  },
  {
    id: "insurance-pricing",
    label: "Life or health insurance risk assessment and pricing",
    tier: "high",
    articles: ["Annex III 5(c)", "Art. 14", "Art. 26"],
    appliesFrom: REGULATORY_DATES.annexIII,
    appliesFromLabel: "2 December 2027",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Annex III 5(c) classifies AI systems used for risk assessment and pricing in relation to natural persons in the case of life and health insurance as high-risk. Art. 14 oversight and Art. 26 deployer obligations follow. Where the same model also processes health data, the GDPR Art. 9 analysis has to be settled before the AI Act one.",
    patterns: [
      /\b(life|health|accident|critical illness)\s+insurance/i,
      /insurance\s+(pricing|premium|premiums|underwriting|risk assessment)/i,
      /(premium|policy)\s+(pricing|calculation|setting)[^.]{0,40}insurance/i,
      /livsforsikring|sundhedsforsikring|ulykkesforsikring|helbredsforsikring/i,
      /forsikringspr(æ|ae)mie|pr(æ|ae)miefasts(æ|ae)ttelse|forsikringstegning/i,
      /risikovurdering[^.]{0,30}forsikring/i,
    ],
  },
  {
    id: "employment-decisions",
    label: "Recruitment, selection or evaluation of workers",
    tier: "high",
    articles: ["Annex III 4", "Art. 14", "Art. 26"],
    appliesFrom: REGULATORY_DATES.annexIII,
    appliesFromLabel: "2 December 2027",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Annex III 4 classifies AI used in employment and worker management as high-risk — recruitment and selection, including the screening and filtering of applications, and decisions on promotion, termination, task allocation and the monitoring or evaluation of performance. Art. 14 oversight and Art. 26 deployer obligations apply, and the works council and GDPR Art. 88 employment-context analysis run in parallel.",
    patterns: [
      /\brecruit(ment|ing|er|ers)?\b/i,
      /\bcv[-\s]?(screen|scree|sort|rank|filter|parsing)/i,
      /r(e|é)sum(e|é)\s+(screen|scree|sort|rank|filter)/i,
      /(screen|shortlist|rank|filter|sift)\w*[^.]{0,25}\b(applicants?|applications?|candidates?|cvs?)\b/i,
      /job\s+applica(nt|tion)s?/i,
      /candidate\s+(screening|selection|shortlist|ranking|evaluation)/i,
      /promotion\s+(decision|recommendation)/i,
      /performance\s+(evaluation|review|appraisal|rating|scoring)/i,
      /employee\s+(monitoring|evaluation|ranking|surveillance)/i,
      /rekrutter/i,
      /cv[-\s]?screening|ans(ø|oe)gningsscreening/i,
      /(screening|sortering|udv(æ|ae)lgelse|rangering)\s+af\s+(job)?ans(ø|oe)gninger/i,
      /kandidatudv(æ|ae)lgelse|kandidatscreening/i,
      /forfremmelse/i,
      /pr(æ|ae)stationsvurdering|medarbejdervurdering|medarbejderevaluering/i,
    ],
  },
  {
    id: "emotion-inference-customers",
    label: "Emotion recognition directed at customers",
    tier: "high",
    articles: ["Annex III 1(c)", "Art. 50(3)", "Art. 14"],
    appliesFrom: REGULATORY_DATES.annexIII,
    appliesFromLabel: "2 December 2027",
    requiredOversight: "human-in-the-loop",
    rationale:
      "Emotion recognition aimed at customers rather than employees is not caught by the Art. 5(1)(f) prohibition, which is expressly limited to the workplace and education institutions. It is instead an Annex III 1(c) high-risk emotion recognition system, with the Art. 50(3) duty to inform the people exposed to it — and that transparency duty binds from 2 August 2026, well before the high-risk obligations do. Deliberately separated from the workplace rule rather than folded into it: citing a prohibition that does not apply would be a worse error than citing none.",
    patterns: [
      /emotion(al)?\s+(recognition|detection|inference|analysis|scoring)/i,
      /\b(detect|infer|measure|assess)\w*\s+(the\s+)?(emotions?|mood|stress levels?|frustration)/i,
      /voice\s+(stress|emotion|tone)\s+(analysis|detection)/i,
      /f(ø|oe)lelsesgenkendelse|f(ø|oe)lelsesanalyse/i,
    ],
    contextPatterns: [
      /\b(customer|customers|client|clients|caller|callers)\b/i,
      /kunde|kunder|borger/i,
    ],
  },

  /* --------------------- Art. 50 — transparency (2 Aug 2026) -------------- */
  {
    id: "art50-customer-facing",
    label: "Customer-facing interaction or AI-generated content sent to customers",
    tier: "limited",
    articles: ["Art. 50"],
    appliesFrom: REGULATORY_DATES.transparency,
    appliesFromLabel: "2 August 2026",
    rationale:
      "Art. 50 transparency obligations were not deferred by the Digital Omnibus and bind from 2 August 2026. Where the system interacts directly with a person, that person must be told they are dealing with AI (Art. 50(1)); where it generates content that reaches the customer, marking and disclosure duties apply (Art. 50(2)), with a four-month grace period to 2 December 2026 for systems already on the market. Which limb applies depends on whether output is issued automatically or reviewed and sent by an employee — a question for Legal, not for this classifier. Note also that Art. 50(1) is not limited to customers: an internal conversational assistant interacts with natural persons too, though there the duty is usually discharged by the interface itself.",
    patterns: [
      /chat\s?bot/i,
      /customer[-\s]facing/i,
      /(draft|generate|write|compose|suggest|reply|respond|answer)\w*[^.]{0,50}\b(to\s+)?(customers?|clients?)\b/i,
      /\b(email|e-mail|letter|letters|message|messages|response|responses|reply|replies)\b[^.]{0,30}\b(to\s+)?(customers?|clients?)\b/i,
      /customer\s+(enquir|inquir|correspondence|communication)/i,
      /sent\s+to\s+(the\s+)?(customer|client)/i,
      /kundechat|kundevendt|kunderettet/i,
      /kundehenvendelser|kundekorrespondance/i,
      // Danish puts the recipient after the noun, often with an adjective in
      // between ("velkomstbrev til nye kunder"), so match the shape rather than
      // a fixed phrase.
      /(brev|breve|mail|mails|e-?mail|e-?mails|besked|beskeder|svar|udkast|kommunikation)[^.]{0,30}til\s+(nye\s+|eksisterende\s+|vores\s+)?kunde/i,
      /sendes\s+til\s+kunde/i,
      /(besvare|udarbejde|generere)\w*[^.]{0,40}kundehenvendelser/i,
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* GDPR flags                                                                  */
/* -------------------------------------------------------------------------- */

const GDPR_PERSONAL = [
  "GDPR Art. 6 — a lawful basis must be identified and documented before processing",
  "GDPR Art. 22 — if the output produces a decision with legal or similarly significant effect, safeguards and a route to human intervention are required",
  "GDPR Art. 35 — a DPIA is required before processing begins",
];

const GDPR_SPECIAL =
  "GDPR Art. 9 — processing special categories of personal data is prohibited unless an Art. 9(2) exception applies";

/**
 * Text markers that force the data-sensitivity floor upward regardless of what
 * the submitter or the model selected. Same escalate-only principle: a
 * description that names CPR numbers is handling personal data, and no
 * dropdown selection changes that.
 */
const PERSONAL_DATA_MARKERS: RegExp[] = [
  /\bcpr[-\s]?(nummer|nr|number)?\b/i,
  /personoplysninger|persondata|personhenf(ø|oe)rbar/i,
  /personal (data|information)|personally identifiable/i,
  /customer records?|kundeoplysninger|kundedata/i,
];

const SPECIAL_CATEGORY_MARKERS: RegExp[] = [
  /health (data|record|information)|helbredsoplysninger|helbredsdata/i,
  /medical (record|history)|sygdom|diagnose/i,
  /biometric data|biometriske data/i,
  /trade union|fagforening/i,
  /religion|religi(ø|oe)s|political opinion|politisk overbevisning/i,
  /sexual orientation|seksuel orientering/i,
];

/* -------------------------------------------------------------------------- */
/* Quick win score                                                             */
/* -------------------------------------------------------------------------- */

export const RISK_PENALTY: Record<AiActTier, number> = {
  minimal: 0,
  limited: 1,
  high: 3,
  /* 99 is not a weight, it is a sentinel: a prohibited use case can never rank
   * above anything else no matter how valuable somebody thinks it is. */
  prohibited: 99,
};

export function computeQuickWinScore(
  businessValue: number,
  implementationEffort: number,
  tier: AiActTier,
): number {
  return businessValue * 2 - implementationEffort - RISK_PENALTY[tier];
}

/* -------------------------------------------------------------------------- */
/* The rule layer                                                              */
/* -------------------------------------------------------------------------- */

export interface RuleLayerInput {
  /** Free text: the raw description, optionally with the title appended. */
  text: string;
  /** Sensitivity as selected by the submitter or proposed by the model. */
  dataSensitivity: DataSensitivity;
  /** The tier the model proposed, if any. Treated as a floor, never a ceiling. */
  modelTier?: AiActTier;
  /** The oversight level the model proposed, if any. */
  modelOversight?: HumanOversight;
}

export interface RuleLayerResult {
  tier: AiActTier;
  articles: string[];
  /** ISO date, or "" when no dated obligation attaches. */
  appliesFrom: string;
  appliesFromLabel: string;
  rationale: string;
  humanOversight: HumanOversight;
  gdprFlags: string[];
  dataSensitivity: DataSensitivity;
  matchedRules: AiActRule[];
  /** True when the rule layer overruled a laxer model proposal. */
  escalated: boolean;
  escalatedFrom?: AiActTier;
  /** True when text markers forced the sensitivity floor up. */
  sensitivityEscalated: boolean;
}

function ruleMatches(rule: AiActRule, text: string): boolean {
  if (!rule.patterns.some((p) => p.test(text))) return false;
  if (!rule.contextPatterns) return true;
  return rule.contextPatterns.some((p) => p.test(text));
}

/** Returns every rule whose trigger appears in the text. */
export function matchRules(text: string): AiActRule[] {
  return AI_ACT_RULES.filter((rule) => ruleMatches(rule, text));
}

function deriveSensitivity(
  declared: DataSensitivity,
  text: string,
): { value: DataSensitivity; escalated: boolean } {
  let value = declared;
  if (SPECIAL_CATEGORY_MARKERS.some((p) => p.test(text))) {
    value = maxSensitivity(value, "special-category");
  } else if (PERSONAL_DATA_MARKERS.some((p) => p.test(text))) {
    value = maxSensitivity(value, "personal");
  }
  return { value, escalated: value !== declared };
}

export function gdprFlagsFor(sensitivity: DataSensitivity): string[] {
  if (sensitivity === "special-category") {
    return [GDPR_SPECIAL, ...GDPR_PERSONAL];
  }
  if (sensitivity === "personal") return [...GDPR_PERSONAL];
  return [];
}

/**
 * Run the deterministic layer.
 *
 * Contract, and the reason this function exists at all:
 *   result.tier >= input.modelTier, always.
 * There is no code path that lowers a tier. If you are tempted to add one,
 * add a second rule that raises the floor for the case you have in mind instead.
 */
export function classify(input: RuleLayerInput): RuleLayerResult {
  const text = input.text ?? "";
  const matched = matchRules(text);

  const modelTier: AiActTier = input.modelTier ?? "minimal";
  const ruleTier = matched.reduce<AiActTier>(
    (acc, rule) => maxTier(acc, rule.tier),
    "minimal",
  );
  const tier = maxTier(modelTier, ruleTier);
  const escalated = isStricterTier(ruleTier, modelTier);

  // Only the rules that actually set the final tier drive the headline date and
  // citations. A limited-risk Art. 50 duty sitting under a high-risk case is
  // still listed, but it does not become the headline "applies from".
  const decisive = matched.filter((r) => r.tier === tier);
  const headline = decisive.length > 0 ? decisive : matched;

  const articles = dedupe(matched.flatMap((r) => r.articles));

  // Earliest binding date among the rules that set the tier.
  const dated = headline
    .filter((r) => r.appliesFrom)
    .sort((a, b) => a.appliesFrom.localeCompare(b.appliesFrom));
  const first = dated[0];

  const oversight = matched.reduce<HumanOversight>(
    (acc, rule) =>
      rule.requiredOversight ? maxOversight(acc, rule.requiredOversight) : acc,
    input.modelOversight ?? "human-in-command",
  );

  const sensitivity = deriveSensitivity(input.dataSensitivity, text);

  const parts: string[] = [];
  if (escalated) {
    parts.push(
      `The deterministic rule layer escalated this from ${modelTier} to ${tier}. A hard rule always wins over the model's proposal, and this layer can only raise a tier, never lower it.`,
    );
  }
  for (const rule of matched) parts.push(`${rule.label}: ${rule.rationale}`);
  if (matched.length === 0) {
    parts.push(
      "No prohibited practice, Annex III high-risk category or Art. 50 transparency trigger was detected in the description. The baseline Art. 4 AI literacy duty still applies — it has been in force since 2 February 2025 — and classification should be revisited if the scope of the use case changes.",
    );
  }
  if (sensitivity.escalated) {
    parts.push(
      `Data sensitivity was raised to "${sensitivity.value}" because the description names data of that kind, regardless of the category selected at intake.`,
    );
  }

  return {
    tier,
    articles,
    appliesFrom: first?.appliesFrom ?? "",
    appliesFromLabel: first?.appliesFromLabel ?? "",
    rationale: parts.join(" "),
    humanOversight: oversight,
    gdprFlags: gdprFlagsFor(sensitivity.value),
    dataSensitivity: sensitivity.value,
    matchedRules: matched,
    escalated,
    escalatedFrom: escalated ? modelTier : undefined,
    sensitivityEscalated: sensitivity.escalated,
  };
}

function dedupe(values: string[]): string[] {
  return Array.from(new Set(values));
}

/** Human-readable summary used next to the tier badge. */
export function tierTimingLabel(result: {
  tier: AiActTier;
  appliesFromLabel: string;
}): string {
  if (result.tier === "prohibited") {
    return "Prohibited practice · in force since 2 February 2025";
  }
  if (!result.appliesFromLabel) {
    return "No tier-specific obligations · Art. 4 AI literacy applies";
  }
  if (result.tier === "high") {
    return `Obligations apply from ${result.appliesFromLabel} (deferred by the Digital Omnibus on AI)`;
  }
  return `Obligations apply from ${result.appliesFromLabel}`;
}
