import { describe, expect, it } from "vitest";
import { runTriage } from "./triage";
import { INTAKE_EXAMPLES } from "../data/examples";

/**
 * Live contract test against the real Gemini Interactions API.
 *
 * Skipped unless VITE_GEMINI_API_KEY is present, so `npm test` stays green and
 * offline on a fresh clone. To run it:
 *
 *     cp .env.example .env      # then paste a key
 *     npm test
 *
 * What it is for: the schema, the response shape and the `outputText` field are
 * the parts of this app that a provider change would break silently. A unit test
 * of the rule layer cannot catch that, so this exists to fail loudly when the
 * API contract moves — rather than discovering it in a demo.
 */
const KEY = import.meta.env.VITE_GEMINI_API_KEY;

describe.skipIf(!KEY)("live Gemini triage", () => {
  it(
    "returns a complete, domain-valid assessment for the pension example",
    { timeout: 60_000 },
    async () => {
      const ex = INTAKE_EXAMPLES[0]!;
      const uc = await runTriage({
        description: ex.description,
        department: ex.department,
        submittedBy: ex.submittedBy,
        language: ex.language,
      });

      expect(uc.titleEn.length).toBeGreaterThan(3);
      expect(uc.titleDa.length).toBeGreaterThan(3);
      expect(uc.businessValue).toBeGreaterThanOrEqual(1);
      expect(uc.businessValue).toBeLessThanOrEqual(5);
      expect(uc.confidenceValue).toBeGreaterThanOrEqual(0);
      expect(uc.confidenceValue).toBeLessThanOrEqual(100);
      expect(uc.reasoning.length).toBeGreaterThan(20);
      expect(uc.auditTrail.length).toBeGreaterThanOrEqual(2);
      expect(uc.auditTrail[0]?.promptVersion).toBe("v1.0.0");
    },
  );

  it(
    "escalates the credit example to high risk end to end",
    { timeout: 60_000 },
    async () => {
      const ex = INTAKE_EXAMPLES[2]!;
      const uc = await runTriage({
        description: ex.description,
        department: ex.department,
        submittedBy: ex.submittedBy,
        language: ex.language,
      });

      expect(uc.aiActTier).toBe("high");
      expect(uc.aiActArticles).toContain("Annex III 5(b)");
      expect(uc.aiActAppliesFrom).toBe("2027-12-02");
      expect(uc.humanOversight).toBe("human-in-the-loop");
    },
  );
});
