import type { Department, OutputLanguage } from "../types/domain";

export interface IntakeExample {
  id: string;
  /** Short chip label. */
  label: string;
  /** What the reviewer should watch for when they click it. */
  hint: string;
  description: string;
  department: Department;
  submittedBy: string;
  language: OutputLanguage;
}

/**
 * Three examples, chosen to cover three different outcomes rather than three
 * variations of the same one:
 *
 *   1. a clean minimal-risk retrieval case  — the ordinary path
 *   2. a customer-facing case               — Art. 50, binding 2 August 2026
 *   3. a creditworthiness case              — Annex III, and the rule layer
 *                                             visibly escalating the model
 *
 * Written in the language a Danish bank employee would actually use, which
 * means two of them are in Danish. The deterministic rule layer matches both
 * languages, so the guardrails do not quietly stop working when someone writes
 * in Danish — which is the realistic case in a Danish bank.
 */
export const INTAKE_EXAMPLES: IntakeExample[] = [
  {
    id: "pension",
    label: "Pension rule lookup",
    hint: "The ordinary path — expect minimal risk and a retrieval assistant.",
    department: "Retail Banking",
    submittedBy: "Mette Sørensen",
    language: "da",
    description:
      "Vores rådgivere bruger 3-4 timer om ugen på manuelt at slå pensionsregler op i vores interne vejledninger, når kunder spørger til overgangen fra ratepension til livrente. Svarene ligger spredt i PDF'er og på intranettet, og vi er ikke altid sikre på, at vi henviser til den nyeste version. Vi vil gerne kunne stille spørgsmålet i almindeligt sprog og få et svar med henvisning til den vejledning, det står i.",
  },
  {
    id: "customer-mail",
    label: "Drafting customer replies",
    hint: "Watch the date: Art. 50 transparency binds from 2 August 2026 — it was not deferred.",
    department: "Retail Banking",
    submittedBy: "Jonas Krogh",
    language: "en",
    description:
      "Our service centre answers around 400 customer emails a week about fees, card blocking and changes to account agreements. Most of them follow the same handful of templates, but advisers still write each one from scratch. We would like a draft reply generated automatically from the incoming message and our product terms, so the adviser only has to check it and send it.",
  },
  {
    id: "credit",
    label: "Credit pre-assessment",
    hint: "The guardrail firing: expect the rule layer to escalate this to high risk, Annex III 5(b).",
    department: "Credit",
    submittedBy: "Anders Lund",
    language: "da",
    description:
      "Når vi behandler ansøgninger om privatlån, laver rådgiveren en indledende kreditvurdering manuelt ud fra budgetskema, kontoudtog og RKI-opslag. Det tager typisk 40 minutter pr. sag. Vi vil gerne have et udkast til vurderingen genereret automatisk med en begrundet indstilling, så rådgiveren kan bruge tiden på samtalen med kunden i stedet for på papirarbejdet.",
  },
];
