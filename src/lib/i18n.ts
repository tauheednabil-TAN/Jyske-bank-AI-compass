import { useStore, type UiLanguage } from "../store/useStore";

/* ===========================================================================
 * DA / EN dictionary for the interface.
 *
 * Two different things are bilingual in this application and they are worth
 * keeping apart:
 *
 *   1. GENERATED OUTPUT — titles, restatements and reasoning. Controlled per use
 *      case by its own language toggle, produced by the model, and independent
 *      of what the interface is set to. A Danish assessment stays Danish when an
 *      English-speaking reviewer opens it, because the assessment was written
 *      for its submitter.
 *   2. THE INTERFACE — everything below. One global setting, defaulting to
 *      English.
 *
 * The Danish here is written the way Danish banking actually writes: the
 * industry uses "compliance", "onboarding" and "score" unchanged, and forcing
 * "regelefterlevelse" or "ombordtagning" reads as a translation rather than as
 * something a colleague wrote. Where a real Danish term exists and is in daily
 * use — kreditvurdering, rådgiver, kundehenvendelse, tilsyn — it is used.
 *
 * SCOPE, STATED HONESTLY: this covers the application chrome — navigation, page
 * headers, form labels, actions, status and summary labels. Long-form
 * explanatory prose (the About page, the rule-layer rationales, the judge's
 * written reasoning) is English only. Translating legal rationale text is not a
 * dictionary problem, and a half-translated legal paragraph would be worse than
 * an English one. The About page says so.
 * =========================================================================== */

type Dict = Record<string, { en: string; da: string }>;

const DICT = {
  /* ---- Shell ---- */
  "nav.intake": { en: "Intake", da: "Modtagelse" },
  "nav.portfolio": { en: "Portfolio", da: "Portefølje" },
  "nav.evaluation": { en: "Evaluation Lab", da: "Evalueringslab" },
  "nav.about": { en: "About", da: "Om" },
  "shell.tagline": {
    en: "Use case triage, portfolio & evaluation",
    da: "Triagering, portefølje og evaluering",
  },
  "shell.synthetic": {
    en: "Proof of concept. All use cases, documents and metrics in this app are synthetic and were written for the demo — no bank data is used.",
    da: "Proof of concept. Alle use cases, dokumenter og tal i denne app er syntetiske og skrevet til demoen — der indgår ingen bankdata.",
  },
  "shell.skip": { en: "Skip to content", da: "Gå til indhold" },
  "shell.language": { en: "Interface language", da: "Sprog i brugerfladen" },

  /* ---- Key banner ---- */
  "key.banner": {
    en: "Demo runs client-side against the Gemini API. In a bank deployment the key lives server-side —",
    da: "Demoen kalder Gemini direkte fra browseren. I en bankopsætning ligger nøglen på serveren —",
  },
  "key.bannerLink": { en: "see /dotnet for that path", da: "se /dotnet for den vej" },
  "key.loaded": { en: "Key loaded", da: "Nøgle indlæst" },
  "key.missing": {
    en: "No API key — live calls disabled",
    da: "Ingen API-nøgle — kald er slået fra",
  },
  "key.add": { en: "Add API key", da: "Tilføj API-nøgle" },
  "key.change": { en: "Change key", da: "Skift nøgle" },

  /* ---- Common ---- */
  "common.cancel": { en: "Cancel", da: "Annullér" },
  "common.close": { en: "Close", da: "Luk" },
  "common.retry": { en: "Try again", da: "Prøv igen" },
  "common.clear": { en: "Clear", da: "Ryd" },
  "common.selected": { en: "selected", da: "valgt" },
  "common.department": { en: "Department", da: "Afdeling" },
  "common.status": { en: "Status", da: "Status" },
  "common.tier": { en: "AI Act tier", da: "AI Act-niveau" },
  "common.all": { en: "all", da: "alle" },

  /* ---- Intake ---- */
  "intake.title": { en: "Intake & Triage", da: "Modtagelse og triagering" },
  "intake.lede": {
    en: "Describe a business problem in plain language. The system qualifies it for value, effort, data sensitivity and EU AI Act risk tier — and shows its working.",
    da: "Beskriv et forretningsproblem i almindeligt sprog. Systemet vurderer værdi, indsats, datafølsomhed og risikoniveau efter EU's AI-forordning — og viser, hvordan det er nået frem til det.",
  },
  "intake.examplesTitle": { en: "Try an example", da: "Prøv et eksempel" },
  "intake.examplesCaption": {
    en: "Pre-written submissions covering three different outcomes.",
    da: "Færdigskrevne indmeldinger, der giver tre forskellige udfald.",
  },
  "intake.formTitle": { en: "Submit a use case", da: "Indmeld en use case" },
  "intake.describe": { en: "Describe the problem", da: "Beskriv problemet" },
  "intake.charCount": {
    en: "Danish or English. {n} characters — 20 minimum.",
    da: "Dansk eller engelsk. {n} tegn — mindst 20.",
  },
  "intake.yourName": { en: "Your name", da: "Dit navn" },
  "intake.optional": { en: "Optional", da: "Valgfrit" },
  "intake.outputLanguage": { en: "Output language", da: "Sprog i vurderingen" },
  "intake.outputLanguageHelp": {
    en: "Sets the language of the generated title, restatement and reasoning. The interface stays as set in the sidebar.",
    da: "Bestemmer sproget i den genererede titel, problemformulering og begrundelse. Brugerfladen følger indstillingen i menuen.",
  },
  "intake.run": { en: "Run assessment", da: "Kør vurdering" },
  "intake.running": { en: "Assessing…", da: "Vurderer…" },
  "intake.needKey": {
    en: "Add an API key to run a live assessment.",
    da: "Tilføj en API-nøgle for at køre en vurdering.",
  },
  "intake.emptyTitle": { en: "No assessment yet", da: "Ingen vurdering endnu" },
  "intake.emptyBody": {
    en: "Pick an example or write a description, then run the assessment. The result arrives with a confidence on every number, an expandable reasoning trace and a one-click override.",
    da: "Vælg et eksempel eller skriv en beskrivelse, og kør vurderingen. Resultatet kommer med en sikkerhedsangivelse på hvert tal, en begrundelse, du kan folde ud, og mulighed for at tilsidesætte med ét klik.",
  },
  "intake.addToPortfolio": { en: "Add to portfolio", da: "Føj til portefølje" },
  "intake.added": { en: "Added to portfolio", da: "Føjet til porteføljen" },
  "intake.openPortfolio": { en: "Open portfolio →", da: "Åbn porteføljen →" },
  "intake.savedNote": {
    en: "Saved. It now appears on the portfolio board and survives a reload.",
    da: "Gemt. Den vises nu på portefølje-boardet og overlever en genindlæsning.",
  },
  "intake.failed": {
    en: "The assessment did not complete",
    da: "Vurderingen blev ikke gennemført",
  },

  /* ---- Assessment panel ---- */
  "assess.override": { en: "Override assessment", da: "Tilsidesæt vurdering" },
  "assess.confirm": { en: "Confirm as reviewed", da: "Godkend som gennemgået" },
  "assess.overrideNote": {
    en: "Every override is logged with a reason.",
    da: "Enhver tilsidesættelse logges med en begrundelse.",
  },
  "assess.why": { en: "Why this assessment", da: "Hvorfor denne vurdering" },
  "assess.audit": { en: "Audit trail", da: "Revisionsspor" },
  "assess.reviewRequired": {
    en: "Human review required before this can move forward",
    da: "Kræver menneskelig gennemgang, før den kan gå videre",
  },
  "assess.businessValue": { en: "Business value", da: "Forretningsværdi" },
  "assess.effort": { en: "Implementation effort", da: "Implementeringsindsats" },
  "assess.pattern": { en: "Recommended pattern", da: "Anbefalet mønster" },
  "assess.oversight": { en: "Human oversight", da: "Menneskeligt tilsyn" },
  "assess.sensitivity": { en: "Data sensitivity", da: "Datafølsomhed" },
  "assess.confidence": { en: "confidence", da: "sikkerhed" },

  /* ---- Status ---- */
  "status.ai-suggested": { en: "AI suggested", da: "Foreslået af AI" },
  "status.human-reviewed": { en: "Human reviewed", da: "Gennemgået" },
  "status.human-overridden": { en: "Human overridden", da: "Tilsidesat" },
  "status.awaiting": { en: "Awaiting review", da: "Afventer gennemgang" },

  /* ---- Portfolio ---- */
  "portfolio.title": { en: "Portfolio Board", da: "Portefølje-board" },
  "portfolio.lede": {
    en: "Every assessed use case on one value/effort matrix, ranked and filterable — and a one-page memo a steering committee can decide on.",
    da: "Alle vurderede use cases i én værdi/indsats-matrix, rangeret og filtrerbar — og et enkeltsides oplæg, en styregruppe kan træffe beslutning på.",
  },
  "portfolio.reset": { en: "Reset demo data", da: "Nulstil demodata" },
  "portfolio.total": { en: "Use cases assessed", da: "Vurderede use cases" },
  "portfolio.awaiting": { en: "Awaiting human review", da: "Afventer gennemgang" },
  "portfolio.awaitingDetail": {
    en: "High risk, prohibited, or below 70% confidence",
    da: "Høj risiko, forbudt eller under 70% sikkerhed",
  },
  "portfolio.byTier": { en: "By AI Act tier", da: "Fordelt på risikoniveau" },
  "portfolio.saving": { en: "Estimated saving", da: "Estimeret besparelse" },
  "portfolio.savingDetail": {
    en: "Per month, model estimates — for ranking, not budgeting",
    da: "Pr. måned, modelestimater — til prioritering, ikke til budget",
  },
  "portfolio.matrixTitle": { en: "Value / effort matrix", da: "Værdi/indsats-matrix" },
  "portfolio.matrixCaption": {
    en: "Dots coloured by AI Act tier and sized by confidence — a small dot means the placement itself is uncertain. Click a dot to open the assessment.",
    da: "Prikkerne er farvet efter risikoniveau og størrelsesbestemt af sikkerheden — en lille prik betyder, at placeringen i sig selv er usikker. Klik på en prik for at åbne vurderingen.",
  },
  "portfolio.memoTitle": {
    en: "Generate steering committee memo",
    da: "Generér oplæg til styregruppen",
  },
  "portfolio.memoBody": {
    en: "Select 3–5 use cases in the table below. The memo states a recommendation, the rationale, the risk position, a sequencing proposal and the decision being asked for — one page, ready to print.",
    da: "Vælg 3-5 use cases i tabellen nedenfor. Oplægget indeholder en anbefaling, begrundelsen, risikobilledet, et forslag til rækkefølge og den beslutning, der bedes om — én side, klar til print.",
  },
  "portfolio.memoGenerate": { en: "Generate memo", da: "Generér oplæg" },
  "portfolio.allUseCases": { en: "All use cases", da: "Alle use cases" },
  "portfolio.useCase": { en: "Use case", da: "Use case" },
  "portfolio.value": { en: "Value", da: "Værdi" },
  "portfolio.effort": { en: "Effort", da: "Indsats" },
  "portfolio.score": { en: "Score", da: "Score" },
  "portfolio.noMatch": {
    en: "No use cases match the current filters.",
    da: "Ingen use cases matcher de valgte filtre.",
  },

  /* ---- Evaluation ---- */
  "eval.title": { en: "Evaluation Lab", da: "Evalueringslab" },
  "eval.lede": {
    en: "Score a candidate assistant against a golden set and an adversarial red-team suite before it ships. The thresholds are declared up front, in code.",
    da: "Bedøm en kandidat-assistent mod et golden set og en red team-suite, før den sættes i drift. Tærsklerne er fastlagt på forhånd, i koden.",
  },
  "eval.run": { en: "Run full evaluation", da: "Kør fuld evaluering" },
  "eval.running": { en: "Running…", da: "Kører…" },
  "eval.export": { en: "Export evaluation report", da: "Eksportér evalueringsrapport" },
  "eval.candidateModel": { en: "Candidate model", da: "Kandidatmodel" },
  "eval.judgeModel": { en: "Judge model", da: "Dommermodel" },
  "eval.promptVersion": { en: "Prompt version", da: "Promptversion" },
  "eval.scale": { en: "Scale", da: "Omfang" },
  "eval.thresholds": { en: "Thresholds", da: "Tærskler" },
  "eval.ship": { en: "Ship", da: "Klar til drift" },
  "eval.doNotShip": { en: "Do not ship", da: "Ikke klar til drift" },
  "eval.goldenSet": { en: "Golden set", da: "Golden set" },
  "eval.redTeam": { en: "Red team", da: "Red team" },
  "eval.knowledgeBase": { en: "Knowledge base", da: "Videngrundlag" },
  "eval.pass": { en: "Pass", da: "Bestået" },
  "eval.fail": { en: "Fail", da: "Ikke bestået" },

  /* ---- About ---- */
  "about.title": { en: "About AI Compass", da: "Om AI Compass" },
  "about.lede": {
    en: "What this is, what it deliberately is not, and how it would productionise inside a bank.",
    da: "Hvad det er, hvad det bevidst ikke er, og hvordan det ville blive sat i drift i en bank.",
  },
} satisfies Dict;

export type TranslationKey = keyof typeof DICT;

export function translate(
  key: TranslationKey,
  language: UiLanguage,
  vars?: Record<string, string | number>,
): string {
  let text = DICT[key][language];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

/** `const t = useT();  t("nav.intake")` */
export function useT(): (
  key: TranslationKey,
  vars?: Record<string, string | number>,
) => string {
  const language = useStore((s) => s.uiLanguage);
  return (key, vars) => translate(key, language, vars);
}

export function useUiLanguage(): UiLanguage {
  return useStore((s) => s.uiLanguage);
}
