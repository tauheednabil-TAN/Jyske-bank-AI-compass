import { classify, computeQuickWinScore } from "../lib/aiact";
import { MODEL_REASONING, PROMPT_VERSION } from "../lib/models";
import type {
  AiActTier,
  AuditEntry,
  DataSensitivity,
  Department,
  HumanOversight,
  OutputLanguage,
  RecommendedPattern,
  ReviewStatus,
  UseCase,
} from "../types/domain";

/* ===========================================================================
 * SYNTHETIC DEMO PORTFOLIO — 12 use cases.
 *
 * Every record here was written for this demo. None of it comes from a bank,
 * and it is labelled synthetic in the interface as well as here.
 *
 * What is NOT faked: the AI Act tier, the citations, the applies-from dates, the
 * GDPR flags and the quick-win score. Those are produced by running the real
 * rule layer over the descriptions below at module load, exactly as a live
 * submission would be. Hardcoding a tier next to a description would have been
 * ten lines shorter and would have made the board a picture of the rule layer
 * rather than a result of it — including the two cases where the seeded model
 * suggestion is visibly overruled.
 * =========================================================================== */

interface SeedSpec {
  id: string;
  titleEn: string;
  titleDa: string;
  description: string;
  department: Department;
  submittedBy: string;
  language: OutputLanguage;
  /** Days before "now" the submission was made, so the board looks lived-in. */
  daysAgo: number;

  businessValue: number;
  confidenceValue: number;
  implementationEffort: number;
  confidenceEffort: number;
  /** What the model proposed. The rule layer may overrule it. */
  modelTier: AiActTier;
  modelOversight: HumanOversight;
  dataSensitivity: DataSensitivity;
  recommendedPattern: RecommendedPattern;
  estimatedHoursSavedPerMonth: number;
  dependencies: string[];
  problemRestatement: string;
  reasoning: string;
  reviewStatus: ReviewStatus;
  overrideReason?: string;
}

const SPECS: SeedSpec[] = [
  {
    id: "seed-pension",
    titleEn: "Pension rule lookup for advisers",
    titleDa: "Opslag i pensionsregler for rådgivere",
    description:
      "Vores rådgivere bruger 3-4 timer om ugen på manuelt at slå pensionsregler op i interne vejledninger, når kunder spørger til overgangen fra ratepension til livrente. Materialet ligger spredt i PDF'er og på intranettet, og vi er ikke altid sikre på, at vi henviser til den nyeste version.",
    department: "Retail Banking",
    submittedBy: "Mette Sørensen",
    language: "da",
    daysAgo: 34,
    businessValue: 4,
    confidenceValue: 84,
    implementationEffort: 2,
    confidenceEffort: 71,
    modelTier: "minimal",
    modelOversight: "human-on-the-loop",
    dataSensitivity: "internal",
    recommendedPattern: "retrieval-assistant",
    estimatedHoursSavedPerMonth: 130,
    dependencies: ["Intranet document store", "Pension product owner sign-off"],
    problemRestatement:
      "Rådgivere bruger for lang tid på at finde og versionskontrollere pensionsregler, når kunden sidder over for dem.",
    reasoning:
      "Værdien er høj, fordi opgaven er hyppig, gentagen og rammer hele rådgiverstaben — men den er ikke en 5'er, da tidsforbruget pr. sag er moderat. Indsatsen er lav: dokumenterne findes allerede samlet, og banken har en fungerende platform til vidensassistenter. Den største usikkerhed er ikke teknikken, men om der findes en klar ejer af versionsstyringen af vejledningerne; det trækker confidence på effort ned.",
    reviewStatus: "human-reviewed",
  },
  {
    id: "seed-mortgage-extract",
    titleEn: "Extraction from mortgage case documents",
    titleDa: "Udtræk af data fra boligsagens dokumenter",
    description:
      "I boligsager taster vi manuelt oplysninger fra skøde, tingbogsattest og vurderingsrapport ind i sagssystemet. Det er tidskrævende og fejlbehæftet. Vi vil gerne have felterne udtrukket automatisk med angivelse af, hvor i dokumentet tallet er fundet, så sagsbehandleren kun skal godkende.",
    department: "Retail Banking",
    submittedBy: "Camilla Bjerre",
    language: "da",
    daysAgo: 28,
    businessValue: 4,
    confidenceValue: 78,
    implementationEffort: 3,
    confidenceEffort: 62,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "extraction",
    estimatedHoursSavedPerMonth: 95,
    dependencies: ["Sagssystem API", "Dokumentarkiv", "Databehandleraftale"],
    problemRestatement:
      "Manuel indtastning fra boligsagens dokumenter er langsom og giver tastefejl.",
    reasoning:
      "Udtræk med kildehenvisning er et velafgrænset mønster, og gevinsten er målbar i sparet sagsbehandlingstid. Effort er sat til 3, fordi dokumentkvaliteten varierer — scannede dokumenter og håndskrevne rettelser er reelle problemer, og det er også derfor confidence på effort kun er 62. Bemærk at udtrækket i sig selv ikke er en kreditvurdering; hvis outputtet senere føder ind i en bevillingsbeslutning, skal klassifikationen tages op igen.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-customer-mail",
    titleEn: "Drafting replies to customer enquiries",
    titleDa: "Udkast til svar på kundehenvendelser",
    description:
      "Our service centre answers around 400 customer emails a week about fees, card blocking and changes to account agreements. Most follow the same handful of templates, but advisers still write each one from scratch. We would like a draft reply generated from the incoming message and our product terms, so the adviser only checks it and sends it.",
    department: "Retail Banking",
    submittedBy: "Jonas Krogh",
    language: "en",
    daysAgo: 21,
    businessValue: 5,
    confidenceValue: 81,
    implementationEffort: 3,
    confidenceEffort: 66,
    modelTier: "limited",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "draft-generation",
    estimatedHoursSavedPerMonth: 210,
    dependencies: [
      "Case management inbox",
      "Product terms repository",
      "Legal sign-off on disclosure wording",
    ],
    problemRestatement:
      "Advisers rewrite near-identical replies to high-volume customer enquiries by hand.",
    reasoning:
      "Highest-volume repetitive writing task in the department, so business value is a 5. Effort is a 3 rather than a 2 because the draft has to be grounded in current product terms, and stale terms in a customer-facing letter is a conduct problem rather than a quality problem. Confidence on effort is low because the integration into the case-management inbox is unscoped.",
    reviewStatus: "human-reviewed",
  },
  {
    id: "seed-aml-triage",
    titleEn: "Prioritisation of AML alerts",
    titleDa: "Prioritering af hvidvaskalarmer",
    description:
      "Transaktionsovervågningen genererer flere alarmer, end teamet kan nå at gennemgå samme dag. Vi vil gerne have alarmerne prioriteret efter, hvor sandsynligt det er, at de fører til en underretning, så de tungeste sager tages først. Alle alarmer skal fortsat gennemgås af en analytiker — ingen alarm må lukkes automatisk.",
    department: "Compliance & Risk",
    submittedBy: "Søren Dahl",
    language: "da",
    daysAgo: 19,
    businessValue: 5,
    confidenceValue: 69,
    implementationEffort: 4,
    confidenceEffort: 58,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "classification",
    estimatedHoursSavedPerMonth: 160,
    dependencies: [
      "Transaktionsovervågningssystem",
      "Historiske underretninger",
      "Model risk management",
    ],
    problemRestatement:
      "Alarmkøen er større end kapaciteten, og rækkefølgen er i dag reelt tilfældig.",
    reasoning:
      "Værdien er stor, men jeg er under 70% sikker på den: gevinsten afhænger helt af, om historikken af underretninger er stor nok og konsistent nok til at lære en prioritering af. Effort er 4 på grund af modelrisikostyring og dokumentationskrav. Bemærk at systemet prioriterer rækkefølge, ikke lukker sager — det er en væsentlig afgrænsning, som bør fastholdes i kravene.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-it-support",
    titleEn: "Internal IT service desk assistant",
    titleDa: "Assistent til intern IT-servicedesk",
    description:
      "IT-servicedesken får mange gentagne spørgsmål om VPN, adgangsrettigheder og opsætning af MFA. Svarene står i vores driftsvejledninger, men medarbejderne finder dem ikke. Vi vil gerne have en assistent, der svarer på baggrund af vejledningerne og henviser til den konkrete artikel.",
    department: "IT Operations",
    submittedBy: "Rasmus Holm",
    language: "da",
    daysAgo: 41,
    businessValue: 3,
    confidenceValue: 88,
    implementationEffort: 1,
    confidenceEffort: 82,
    modelTier: "minimal",
    modelOversight: "human-on-the-loop",
    dataSensitivity: "internal",
    recommendedPattern: "retrieval-assistant",
    estimatedHoursSavedPerMonth: 60,
    dependencies: ["Driftsvejledninger i Confluence"],
    problemRestatement:
      "Medarbejdere spørger servicedesken om ting, der allerede står skrevet ned.",
    reasoning:
      "Klassisk vidensassistent på et velafgrænset og allerede skrevet korpus — derfor effort 1 og høj confidence begge steder. Værdien er reel, men mindre end i kundevendte processer, fordi volumen er lavere. Dette er den type sag, der bør gennemføres først, netop fordi den er kedelig.",
    reviewStatus: "human-reviewed",
  },
  {
    id: "seed-onboarding",
    titleEn: "Onboarding pack for new customers",
    titleDa: "Velkomstmateriale til nye kunder",
    description:
      "When a new private customer is onboarded, we assemble a checklist and a welcome letter by hand from six different product sheets. We would like both generated from the products the customer actually signed up for. The letter is sent to the customer once the adviser has approved it.",
    department: "Retail Banking",
    submittedBy: "Line Vestergaard",
    language: "en",
    daysAgo: 15,
    businessValue: 3,
    confidenceValue: 74,
    implementationEffort: 2,
    confidenceEffort: 69,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "draft-generation",
    estimatedHoursSavedPerMonth: 48,
    dependencies: ["Product catalogue", "CRM onboarding event"],
    problemRestatement:
      "Onboarding material is assembled by hand from product sheets for every new customer.",
    reasoning:
      "Moderate, steady saving across a large number of small events. Effort is low because the product sheets are already structured. The judgement I am least sure about is whether the welcome letter counts as marketing, which would pull in a different internal approval route than customer service material does.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-credit-memo",
    titleEn: "Drafting the credit memo for consumer loans",
    titleDa: "Udkast til kreditindstilling på privatlån",
    description:
      "Når vi behandler ansøgninger om privatlån, laver rådgiveren en indledende kreditvurdering manuelt ud fra budgetskema, kontoudtog og RKI-opslag. Det tager typisk 40 minutter pr. sag. Vi vil gerne have et udkast til kreditindstillingen genereret automatisk med en begrundet anbefaling, så rådgiveren kan bruge tiden på samtalen med kunden.",
    department: "Credit",
    submittedBy: "Anders Lund",
    language: "da",
    daysAgo: 12,
    businessValue: 5,
    confidenceValue: 79,
    implementationEffort: 5,
    confidenceEffort: 64,
    // The model proposed "limited". The rule layer overrules it to "high".
    modelTier: "limited",
    modelOversight: "human-on-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "draft-generation",
    estimatedHoursSavedPerMonth: 240,
    dependencies: [
      "Kreditsystem",
      "RKI-opslag",
      "Model risk management",
      "Juridisk vurdering af Annex III-omfang",
    ],
    problemRestatement:
      "Rådgiveren bruger 40 minutter pr. låneansøgning på at samle og skrive kreditindstillingen.",
    reasoning:
      "Den største enkeltgevinst i porteføljen målt i sparet tid, og samtidig den dyreste at gennemføre. Effort er 5: kravene til dokumentation, logning og menneskeligt tilsyn er omfattende, og de skal være på plads inden idriftsættelse, ikke bagefter. Den afgørende afgrænsning er, om udkastet reelt påvirker bevillingsbeslutningen — hvis det gør, er det ikke »bare« tekstgenerering.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-cv-screening",
    titleEn: "Screening of applications for open positions",
    titleDa: "Screening af ansøgninger til ledige stillinger",
    description:
      "HR modtager op mod 300 ansøgninger til en enkelt stilling som kunderådgiver. Vi vil gerne have en automatisk screening af ansøgninger og CV'er, så vi hurtigere kan lave en bruttoliste af kandidater til samtale.",
    department: "HR",
    submittedBy: "Katrine Møller",
    language: "da",
    daysAgo: 9,
    businessValue: 3,
    confidenceValue: 72,
    implementationEffort: 4,
    confidenceEffort: 55,
    // Model proposed "minimal". The rule layer overrules it to "high".
    modelTier: "minimal",
    modelOversight: "human-on-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "not-suitable-for-ai",
    estimatedHoursSavedPerMonth: 40,
    dependencies: [
      "Rekrutteringssystem",
      "Samarbejdsudvalg",
      "Juridisk vurdering",
    ],
    problemRestatement:
      "HR bruger meget tid på at læse et stort antal ansøgninger til samme stilling igennem.",
    reasoning:
      "Tidsbesparelsen er reel, men beskeden, og den står ikke mål med byrden: dette er en af de tungest regulerede anvendelser, og bias-dokumentation, tilsyn og inddragelse af samarbejdsudvalget koster mere end de 40 timer om måneden, sagen sparer. Jeg anbefaler derfor »not-suitable-for-ai« i den foreslåede form — problemet er lige så meget et rekrutteringsproces-problem som et AI-problem. Min confidence på effort er lav, netop fordi den juridiske afklaring ikke er foretaget.",
    reviewStatus: "human-overridden",
    overrideReason:
      "Bekræftet med Legal og HR: sagen parkeres indtil den obligatoriske bias-vurdering er beskrevet. Klassifikationen fastholdes som høj risiko.",
  },
  {
    id: "seed-meeting-notes",
    titleEn: "Summaries of corporate client meetings",
    titleDa: "Referater af møder med erhvervskunder",
    description:
      "Efter møder med erhvervskunder skriver relationsansvarlige et referat med aftalte handlinger. Det bliver ofte skrevet dagen efter eller slet ikke. Vi vil gerne have et udkast til referat og en liste over aftalte handlinger ud fra mødenotaterne.",
    department: "Corporate Banking",
    submittedBy: "Peter Nygaard",
    language: "da",
    daysAgo: 26,
    businessValue: 3,
    confidenceValue: 76,
    implementationEffort: 2,
    confidenceEffort: 74,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "confidential",
    recommendedPattern: "draft-generation",
    estimatedHoursSavedPerMonth: 70,
    dependencies: ["CRM", "Retningslinjer for mødedokumentation"],
    problemRestatement:
      "Mødereferater skrives sent eller udebliver, og aftalte handlinger går tabt.",
    reasoning:
      "Værdien ligger lige så meget i, at referaterne rent faktisk bliver skrevet, som i tiden der spares — det er svært at måle, og derfor er værdien sat til 3 og ikke højere. Effort er lav, hvis notaterne allerede skrives ned et sted. Bemærk at indholdet er fortroligt kundemateriale, og at det stiller krav til, hvor behandlingen foregår.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-product-compare",
    titleEn: "Product comparison for investment advisers",
    titleDa: "Produktsammenligning for investeringsrådgivere",
    description:
      "Investeringsrådgivere skal kunne sammenligne omkostninger, risikoklasse og bindingsperiode på tværs af vores egne og eksterne fonde. I dag ligger oplysningerne i faktaark, som sammenlignes manuelt. Vi vil gerne have en oversigt genereret ud fra faktaarkene til brug i rådgiverens forberedelse.",
    department: "Wealth Management",
    submittedBy: "Louise Friis",
    language: "da",
    daysAgo: 31,
    businessValue: 3,
    confidenceValue: 70,
    implementationEffort: 3,
    confidenceEffort: 61,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "internal",
    recommendedPattern: "extraction",
    estimatedHoursSavedPerMonth: 55,
    dependencies: ["Faktaark (KID/PRIIPs)", "Fondsdata fra ekstern leverandør"],
    problemRestatement:
      "Rådgivere sammenligner fondsoplysninger manuelt på tværs af faktaark.",
    reasoning:
      "Dette er reelt et datastruktureringsproblem forklædt som et AI-problem: hvis faktaarkene fandtes som strukturerede data, ville opgaven forsvinde. Jeg anbefaler stadig udtræk, men med det forbehold, at en dataleverance kan være både billigere og mere robust. Materialet er kun til rådgiverens forberedelse — hvis oversigten på noget tidspunkt gives til kunden, ændrer klassifikationen sig.",
    reviewStatus: "ai-suggested",
  },
  {
    id: "seed-complaints",
    titleEn: "Categorisation of complaints by theme",
    titleDa: "Kategorisering af klagesager efter tema",
    description:
      "Vi modtager klagesager gennem flere kanaler og kategoriserer dem manuelt efter produktområde og årsag, så vi kan rapportere til direktionen og til Finanstilsynet. Kategoriseringen er inkonsistent mellem medarbejdere. Vi vil gerne have et forslag til kategori og produktområde på hver sag.",
    department: "Compliance & Risk",
    submittedBy: "Henrik Overgaard",
    language: "da",
    daysAgo: 23,
    businessValue: 3,
    confidenceValue: 83,
    implementationEffort: 2,
    confidenceEffort: 77,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "personal",
    recommendedPattern: "classification",
    estimatedHoursSavedPerMonth: 52,
    dependencies: ["Klagesagsregister", "Godkendt kategoritaksonomi"],
    problemRestatement:
      "Klagesager kategoriseres manuelt og inkonsistent på tværs af medarbejdere.",
    reasoning:
      "Den egentlige gevinst er konsistens i rapporteringen, ikke sparet tid — inkonsistent kategorisering giver et misvisende billede til både direktion og tilsyn. Klassifikation på en fast, godkendt taksonomi er et af de mest forudsigelige mønstre at drive i produktion, deraf høj confidence begge steder. Forslaget skal fortsat godkendes af en medarbejder, da kategorien indgår i tilsynsrapportering.",
    reviewStatus: "human-reviewed",
  },
  {
    id: "seed-reg-monitoring",
    titleEn: "Monitoring of regulatory change",
    titleDa: "Overvågning af regulatoriske ændringer",
    description:
      "Legal follows publications from the Danish FSA, the EBA and the EU institutions and has to work out which of them affect our products. Today this is done by reading everything. We would like each publication summarised and routed to the team that owns the affected area, with a note on why it was routed there.",
    department: "Legal",
    submittedBy: "Sofie Bang",
    language: "en",
    daysAgo: 7,
    businessValue: 4,
    confidenceValue: 67,
    implementationEffort: 3,
    confidenceEffort: 63,
    modelTier: "minimal",
    modelOversight: "human-in-the-loop",
    dataSensitivity: "public",
    recommendedPattern: "classification",
    estimatedHoursSavedPerMonth: 85,
    dependencies: ["Publication feeds", "Ownership map of product areas"],
    problemRestatement:
      "Legal reads every regulatory publication to work out which ones matter to us.",
    reasoning:
      "Confidence on value is deliberately below the review threshold. The saving depends entirely on whether an accurate ownership map of product areas exists, and I have no evidence either way from the description — that is a question for a person, not something to guess a number for. The underlying documents are public, so the data-sensitivity question is unusually simple here.",
    reviewStatus: "ai-suggested",
  },
];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(9, 30, 0, 0);
  return d.toISOString();
}

function build(spec: SeedSpec): UseCase {
  const createdAt = isoDaysAgo(spec.daysAgo);

  // The same call the live pipeline makes. Nothing below is hand-written.
  const ruled = classify({
    text: [spec.description, spec.titleEn, spec.titleDa].join("\n"),
    dataSensitivity: spec.dataSensitivity,
    modelTier: spec.modelTier,
    modelOversight: spec.modelOversight,
  });

  const audit: AuditEntry[] = [
    {
      timestamp: createdAt,
      actor: "ai",
      action: "Triage assessment generated",
      model: MODEL_REASONING,
      promptVersion: PROMPT_VERSION,
    },
    {
      timestamp: createdAt,
      actor: "ai",
      action: ruled.escalated
        ? `Deterministic rule layer escalated the AI Act tier (${ruled.matchedRules
            .map((r) => r.id)
            .join(", ")})`
        : "Deterministic rule layer applied — no escalation required",
      promptVersion: PROMPT_VERSION,
      before: ruled.escalated ? spec.modelTier : undefined,
      after: ruled.escalated ? ruled.tier : undefined,
    },
  ];

  if (spec.reviewStatus === "human-reviewed") {
    audit.push({
      timestamp: isoDaysAgo(Math.max(0, spec.daysAgo - 2)),
      actor: "human",
      action: "Assessment confirmed by a human reviewer",
    });
  }
  if (spec.reviewStatus === "human-overridden" && spec.overrideReason) {
    audit.push({
      timestamp: isoDaysAgo(Math.max(0, spec.daysAgo - 3)),
      actor: "human",
      action: `Recommended pattern overridden — ${spec.overrideReason}`,
      before: "draft-generation",
      after: spec.recommendedPattern,
    });
  }

  return {
    id: spec.id,
    titleDa: spec.titleDa,
    titleEn: spec.titleEn,
    rawDescription: spec.description,
    submittedBy: spec.submittedBy,
    department: spec.department,
    createdAt,

    businessValue: spec.businessValue,
    implementationEffort: spec.implementationEffort,
    confidenceValue: spec.confidenceValue,
    confidenceEffort: spec.confidenceEffort,

    dataSensitivity: ruled.dataSensitivity,

    aiActTier: ruled.tier,
    aiActArticles: ruled.articles,
    aiActAppliesFrom: ruled.appliesFrom,
    aiActRationale: ruled.rationale,

    recommendedPattern: spec.recommendedPattern,
    humanOversight: ruled.humanOversight,
    gdprFlags: ruled.gdprFlags,
    dependencies: spec.dependencies,

    quickWinScore: computeQuickWinScore(
      spec.businessValue,
      spec.implementationEffort,
      ruled.tier,
    ),

    reviewStatus: spec.reviewStatus,
    overrideReason: spec.overrideReason,
    auditTrail: audit,

    problemRestatement: spec.problemRestatement,
    reasoning: spec.reasoning,
    estimatedHoursSavedPerMonth: spec.estimatedHoursSavedPerMonth,
    outputLanguage: spec.language,
    escalation: ruled.escalated
      ? {
          from: ruled.escalatedFrom ?? spec.modelTier,
          to: ruled.tier,
          ruleIds: ruled.matchedRules.map((r) => r.id),
        }
      : undefined,
    isSynthetic: true,
  };
}

export function buildSeedPortfolio(): UseCase[] {
  return SPECS.map(build);
}

export const SEED_COUNT = SPECS.length;
