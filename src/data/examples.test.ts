import { describe, expect, it } from "vitest";
import { INTAKE_EXAMPLES } from "./examples";
import { classify } from "../lib/aiact";

/**
 * The three intake examples are the first thing a reviewer clicks, so what the
 * guardrails do with them is pinned here rather than left to chance. These
 * assertions cover the deterministic half of the pipeline — no model call, no
 * API key, no network.
 */

const ruleTierFor = (id: string, modelTier: "minimal" | "limited" = "minimal") => {
  const ex = INTAKE_EXAMPLES.find((e) => e.id === id);
  if (!ex) throw new Error(`Example ${id} is missing`);
  return classify({
    text: ex.description,
    dataSensitivity: "internal",
    modelTier,
  });
};

describe("intake examples", () => {
  it("ships exactly three, covering three different outcomes", () => {
    expect(INTAKE_EXAMPLES).toHaveLength(3);
    const tiers = INTAKE_EXAMPLES.map((e) => ruleTierFor(e.id).tier);
    expect(new Set(tiers).size).toBe(3);
  });

  it("leaves the pension lookup at minimal risk", () => {
    const r = ruleTierFor("pension");
    expect(r.tier).toBe("minimal");
    expect(r.matchedRules).toHaveLength(0);
  });

  it("catches the customer-reply example under Art. 50, binding 2 August 2026", () => {
    const r = ruleTierFor("customer-mail");
    expect(r.tier).toBe("limited");
    expect(r.articles).toContain("Art. 50");
    expect(r.appliesFrom).toBe("2026-08-02");
  });

  it("escalates the Danish credit example to high risk", () => {
    // The demo moment: the model is told minimal, the rule layer overrules it.
    const r = ruleTierFor("credit", "minimal");
    expect(r.tier).toBe("high");
    expect(r.escalated).toBe(true);
    expect(r.articles).toContain("Annex III 5(b)");
    expect(r.appliesFrom).toBe("2027-12-02");
    expect(r.humanOversight).toBe("human-in-the-loop");
  });

  it("keeps the Danish examples in Danish", () => {
    const danish = INTAKE_EXAMPLES.filter((e) => e.language === "da");
    expect(danish.length).toBeGreaterThanOrEqual(2);
    for (const ex of danish) {
      expect(ex.description).toMatch(/[æøåÆØÅ]/);
    }
  });
});
