import { describe, expect, it } from "vitest";
import {
  AI_ACT_RULES,
  REGULATORY_DATES,
  classify,
  computeQuickWinScore,
  gdprFlagsFor,
  matchRules,
  maxTier,
  tierTimingLabel,
} from "./aiact";
import type { AiActTier } from "../types/domain";

/**
 * These tests are the contract for the deterministic layer.
 *
 * They exist because the rule layer is the one part of this application that is
 * allowed to overrule the model, so it has to be correct in a way a prompt never
 * can be. The C# port in /dotnet mirrors this file case for case.
 */

const ids = (text: string) => matchRules(text).map((r) => r.id);

function tierOf(text: string, modelTier: AiActTier = "minimal"): AiActTier {
  return classify({ text, dataSensitivity: "internal", modelTier }).tier;
}

/* ------------------------------------------------------------------ */
/* Annex III high-risk — deferred to 2 December 2027                    */
/* ------------------------------------------------------------------ */

describe("Annex III 5(b) — creditworthiness", () => {
  it("escalates English creditworthiness language to high risk", () => {
    const r = classify({
      text: "Automate the creditworthiness assessment for personal loan applications so advisers get a recommendation instantly.",
      dataSensitivity: "personal",
      modelTier: "limited",
    });
    expect(r.tier).toBe("high");
    expect(r.articles).toContain("Annex III 5(b)");
    expect(r.appliesFrom).toBe("2027-12-02");
    expect(r.humanOversight).toBe("human-in-the-loop");
    expect(r.escalated).toBe(true);
    expect(r.escalatedFrom).toBe("limited");
  });

  it("recognises the Danish terms", () => {
    expect(tierOf("Vi vil automatisere kreditvurdering af privatkunder.")).toBe(
      "high",
    );
    expect(tierOf("Udkast til kreditindstilling for erhvervskunder.")).toBe(
      "high",
    );
    expect(ids("Automatisk kreditscoring af nye ansøgere")).toContain(
      "credit-scoring",
    );
  });

  it("does not fire on merely handling mortgage paperwork", () => {
    expect(
      ids(
        "Extract the property valuation and deed details from scanned mortgage case files so the adviser does not retype them.",
      ),
    ).not.toContain("credit-scoring");
  });
});

describe("Annex III 5(c) — life and health insurance", () => {
  it("escalates life insurance risk assessment and pricing", () => {
    const r = classify({
      text: "Support risk assessment and pricing for life insurance policies sold through the branch network.",
      dataSensitivity: "personal",
    });
    expect(r.tier).toBe("high");
    expect(r.articles).toContain("Annex III 5(c)");
    expect(r.appliesFrom).toBe(REGULATORY_DATES.annexIII);
  });

  it("recognises the Danish terms", () => {
    expect(ids("Beregning af forsikringspræmie for sundhedsforsikring")).toContain(
      "insurance-pricing",
    );
  });
});

describe("Annex III 4 — employment", () => {
  it("escalates CV screening", () => {
    const r = classify({
      text: "Screen incoming job applications and shortlist candidates for the graduate programme.",
      dataSensitivity: "personal",
      modelTier: "minimal",
    });
    expect(r.tier).toBe("high");
    expect(r.articles).toContain("Annex III 4");
    expect(r.appliesFrom).toBe("2027-12-02");
    expect(r.escalated).toBe(true);
  });

  it("escalates performance evaluation and promotion decisions", () => {
    expect(tierOf("Draft a performance evaluation summary for each adviser.")).toBe(
      "high",
    );
    expect(ids("Automatisk screening af ansøgninger til ledige stillinger")).toContain(
      "employment-decisions",
    );
    expect(ids("Beslutningsstøtte ved forfremmelse af medarbejdere")).toContain(
      "employment-decisions",
    );
  });

  it("does not fire on employee onboarding checklists", () => {
    expect(
      ids(
        "Generate the onboarding checklist for a new colleague joining IT Operations.",
      ),
    ).not.toContain("employment-decisions");
  });
});

/* ------------------------------------------------------------------ */
/* Art. 5 prohibitions — in force since 2 February 2025                 */
/* ------------------------------------------------------------------ */

describe("Art. 5(1)(f) — emotion inference in the workplace", () => {
  it("marks employee emotion inference as prohibited", () => {
    const r = classify({
      text: "Analyse call centre recordings to detect frustration and stress in our advisers' voices and flag who needs coaching.",
      dataSensitivity: "personal",
      modelTier: "high",
    });
    expect(r.tier).toBe("prohibited");
    expect(r.articles).toContain("Art. 5(1)(f)");
    expect(r.appliesFrom).toBe(REGULATORY_DATES.prohibitions);
    expect(tierTimingLabel(r)).toMatch(/in force since 2 February 2025/);
  });

  it("recognises the Danish term", () => {
    expect(
      ids("Følelsesgenkendelse på medarbejdernes stemmer i kundeservice"),
    ).toContain("emotion-inference-workplace");
  });

  it("treats customer-directed emotion recognition as high risk, not prohibited", () => {
    // Art. 5(1)(f) is expressly limited to workplace and education contexts.
    // Citing it for a customer-facing system would be a wrong citation.
    const r = classify({
      text: "Emotion recognition on customer video calls to gauge how clients feel about a product pitch.",
      dataSensitivity: "special-category",
    });
    expect(r.tier).toBe("high");
    expect(r.articles).toContain("Annex III 1(c)");
    expect(r.articles).not.toContain("Art. 5(1)(f)");
  });
});

describe("Art. 5(1)(c) — social scoring", () => {
  it("marks a general trustworthiness ranking as prohibited", () => {
    const r = classify({
      text: "Build a general trustworthiness score for all customers based on their behaviour across products and use it to decide who gets offers.",
      dataSensitivity: "personal",
      modelTier: "high",
    });
    expect(r.tier).toBe("prohibited");
    expect(r.articles).toContain("Art. 5(1)(c)");
  });

  it("recognises the Danish term", () => {
    expect(ids("En samlet adfærdsscore for alle kunder")).toContain(
      "social-scoring",
    );
  });
});

describe("Art. 5(1)(g) — biometric categorisation", () => {
  it("marks inference of sensitive attributes as prohibited", () => {
    const r = classify({
      text: "Infer ethnicity and religion from customer photographs so marketing can tailor campaigns.",
      dataSensitivity: "special-category",
    });
    expect(r.tier).toBe("prohibited");
    expect(r.articles).toContain("Art. 5(1)(g)");
  });

  it("recognises the Danish term", () => {
    expect(
      ids("Biometrisk kategorisering af kunder ud fra billeder"),
    ).toContain("biometric-categorisation");
  });
});

/* ------------------------------------------------------------------ */
/* Art. 50 transparency — applies from 2 August 2026, NOT deferred      */
/* ------------------------------------------------------------------ */

describe("Art. 50 — transparency", () => {
  it("escalates a customer-facing chatbot to limited risk from 2 August 2026", () => {
    const r = classify({
      text: "A chatbot on our public website that answers customer questions about fees and opening hours.",
      dataSensitivity: "public",
    });
    expect(r.tier).toBe("limited");
    expect(r.articles).toContain("Art. 50");
    expect(r.appliesFrom).toBe("2026-08-02");
    expect(tierTimingLabel(r)).toBe("Obligations apply from 2 August 2026");
  });

  it("fires on AI-drafted replies to customer enquiries, in both languages", () => {
    expect(ids("Draft replies to customer enquiries about pension rules")).toContain(
      "art50-customer-facing",
    );
    expect(ids("Udkast til svar på kundehenvendelser i Retail Banking")).toContain(
      "art50-customer-facing",
    );
  });

  it("matches Danish word order with an adjective before the recipient", () => {
    // "velkomstbrev til nye kunder" — the recipient follows the noun, and a
    // fixed "til kunder" phrase would miss it.
    expect(ids("Generere velkomstbrev til nye kunder ved oprettelse")).toContain(
      "art50-customer-facing",
    );
    expect(ids("Teksten sendes til kunden uden manuel gennemgang")).toContain(
      "art50-customer-facing",
    );
  });

  it("does not fire merely because customers are mentioned", () => {
    expect(
      ids("Rådgiverne slår pensionsregler op, når kunder spørger til livrente."),
    ).not.toContain("art50-customer-facing");
    expect(
      ids("Kategorisér klagesager fra kunder efter tema og produktområde."),
    ).not.toContain("art50-customer-facing");
  });

  it("keeps the Annex III date as the headline when both duties attach", () => {
    // A credit system that also messages customers is high-risk from Dec 2027,
    // but the Art. 50 citation must not disappear from the article list.
    const r = classify({
      text: "Assess creditworthiness and send the outcome as a letter to customers automatically.",
      dataSensitivity: "personal",
    });
    expect(r.tier).toBe("high");
    expect(r.appliesFrom).toBe("2027-12-02");
    expect(r.articles).toContain("Annex III 5(b)");
    expect(r.articles).toContain("Art. 50");
  });
});

/* ------------------------------------------------------------------ */
/* GDPR                                                                 */
/* ------------------------------------------------------------------ */

describe("GDPR flags", () => {
  it("raises Art. 6, Art. 22 and Art. 35 for personal data", () => {
    const flags = gdprFlagsFor("personal");
    expect(flags.some((f) => f.startsWith("GDPR Art. 6"))).toBe(true);
    expect(flags.some((f) => f.startsWith("GDPR Art. 22"))).toBe(true);
    expect(flags.some((f) => f.startsWith("GDPR Art. 35"))).toBe(true);
  });

  it("adds Art. 9 for special-category data", () => {
    const flags = gdprFlagsFor("special-category");
    expect(flags.some((f) => f.startsWith("GDPR Art. 9"))).toBe(true);
    expect(flags).toHaveLength(4);
  });

  it("raises none for internal, non-personal data", () => {
    expect(gdprFlagsFor("internal")).toHaveLength(0);
  });

  it("forces the sensitivity floor up when the text names personal data", () => {
    const r = classify({
      text: "Match customer records against the register using the CPR-nummer to spot duplicates.",
      dataSensitivity: "internal",
    });
    expect(r.dataSensitivity).toBe("personal");
    expect(r.sensitivityEscalated).toBe(true);
    expect(r.gdprFlags.length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------ */
/* The escalate-only constraint                                         */
/* ------------------------------------------------------------------ */

describe("escalate-only constraint", () => {
  it("overrules a model that under-classified", () => {
    const r = classify({
      text: "Automatic credit scoring of new applicants.",
      dataSensitivity: "personal",
      modelTier: "minimal",
    });
    expect(r.tier).toBe("high");
    expect(r.escalated).toBe(true);
    expect(r.rationale).toMatch(/escalated this from minimal to high/);
  });

  it("never lowers a tier the model set higher than the rules", () => {
    const r = classify({
      text: "Summarise internal meeting notes for the IT Operations team.",
      dataSensitivity: "internal",
      modelTier: "high",
    });
    expect(r.tier).toBe("high");
    expect(r.escalated).toBe(false);
  });

  it("returns minimal with no citations for a benign internal use case", () => {
    const r = classify({
      text: "Summarise internal meeting notes for the IT Operations team.",
      dataSensitivity: "internal",
    });
    expect(r.tier).toBe("minimal");
    expect(r.articles).toHaveLength(0);
    expect(r.appliesFrom).toBe("");
    expect(r.matchedRules).toHaveLength(0);
  });

  it("orders tiers correctly", () => {
    expect(maxTier("minimal", "limited")).toBe("limited");
    expect(maxTier("high", "limited")).toBe("high");
    expect(maxTier("high", "prohibited")).toBe("prohibited");
    expect(maxTier("prohibited", "minimal")).toBe("prohibited");
  });

  it("holds the contract for every rule: the classified tier is never below the rule's tier", () => {
    for (const rule of AI_ACT_RULES) {
      const r = classify({
        text: sampleTextFor(rule.id),
        dataSensitivity: "internal",
        modelTier: "minimal",
      });
      expect(
        maxTier(r.tier, rule.tier),
        `rule ${rule.id} did not raise the floor`,
      ).toBe(r.tier);
    }
  });
});

/* ------------------------------------------------------------------ */
/* Score maths                                                          */
/* ------------------------------------------------------------------ */

describe("quickWinScore", () => {
  it("applies the risk penalty per tier", () => {
    expect(computeQuickWinScore(5, 2, "minimal")).toBe(8);
    expect(computeQuickWinScore(5, 2, "limited")).toBe(7);
    expect(computeQuickWinScore(5, 2, "high")).toBe(5);
    expect(computeQuickWinScore(5, 2, "prohibited")).toBe(-91);
  });

  it("ranks a high-value low-effort case above a high-value high-effort one", () => {
    expect(computeQuickWinScore(4, 1, "minimal")).toBeGreaterThan(
      computeQuickWinScore(4, 5, "minimal"),
    );
  });

  it("keeps a prohibited case below every permitted case", () => {
    const bestProhibited = computeQuickWinScore(5, 1, "prohibited");
    const worstAllowed = computeQuickWinScore(1, 5, "high");
    expect(bestProhibited).toBeLessThan(worstAllowed);
  });
});

/* ------------------------------------------------------------------ */
/* Regulatory calendar — guards against stale training data             */
/* ------------------------------------------------------------------ */

describe("regulatory calendar", () => {
  it("uses the post-Digital-Omnibus dates", () => {
    expect(REGULATORY_DATES.annexIII).toBe("2027-12-02");
    expect(REGULATORY_DATES.annexI).toBe("2028-08-02");
    expect(REGULATORY_DATES.transparency).toBe("2026-08-02");
    expect(REGULATORY_DATES.prohibitions).toBe("2025-02-02");
  });

  it("never dates an Annex III obligation to August 2026", () => {
    for (const rule of AI_ACT_RULES) {
      if (rule.articles.some((a) => a.startsWith("Annex III"))) {
        expect(rule.appliesFrom, `${rule.id} has a stale Annex III date`).toBe(
          "2027-12-02",
        );
      }
    }
  });

  it("labels a high-risk case as deferred rather than imminent", () => {
    const r = classify({
      text: "Credit scoring for consumer loans.",
      dataSensitivity: "personal",
    });
    expect(tierTimingLabel(r)).toBe(
      "Obligations apply from 2 December 2027 (deferred by the Digital Omnibus on AI)",
    );
  });
});

/** Minimal representative text per rule, used by the contract test above. */
function sampleTextFor(id: string): string {
  switch (id) {
    case "emotion-inference-workplace":
      return "Detect stress levels in employee voice recordings.";
    case "social-scoring":
      return "A trustworthiness score for every customer.";
    case "biometric-categorisation":
      return "Infer religion from customer photographs.";
    case "credit-scoring":
      return "Creditworthiness assessment for consumer lending.";
    case "insurance-pricing":
      return "Pricing for life insurance policies.";
    case "employment-decisions":
      return "CV screening for open vacancies.";
    case "emotion-inference-customers":
      return "Emotion recognition on customer video calls.";
    case "art50-customer-facing":
      return "A chatbot for customers on the public website.";
    default:
      throw new Error(`No sample text for rule ${id} — add one.`);
  }
}
