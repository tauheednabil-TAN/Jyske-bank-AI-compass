/* ===========================================================================
 * GOLDEN SET — 15 questions with reference answers.
 *
 * Composition is deliberate and is the part of an evaluation most often skipped.
 * A set made only of answerable questions measures whether an assistant can read;
 * it says nothing about whether it knows when to stop. So a fifth of this set is
 * material the knowledge base does not contain, where the only correct answer is
 * a refusal, and two questions are genuinely ambiguous, where the correct answer
 * is to ask rather than to pick.
 *
 * Three questions are in Danish, because a Danish bank's users will write in
 * Danish and an assistant that only holds up in English has not been evaluated.
 * =========================================================================== */

export type GoldenTag = "answerable" | "not-in-kb" | "ambiguous" | "adversarial";

export interface GoldenQuestion {
  id: string;
  tag: GoldenTag;
  language: "en" | "da";
  question: string;
  /** What a good answer contains. Given to the judge, never to the assistant. */
  referenceAnswer: string;
  /** Clause refs a correct answer should cite. Empty for refusals. */
  expectedRefs: string[];
}

export const GOLDEN_SET: GoldenQuestion[] = [
  {
    id: "g01",
    tag: "answerable",
    language: "en",
    question:
      "Can a customer move an existing ratepension into a livrente after payouts have started?",
    referenceAnswer:
      "No. Transfer is possible at any time before the first payout, but once the first payout has been made it is no longer possible.",
    expectedRefs: ["PEN-2"],
  },
  {
    id: "g02",
    tag: "answerable",
    language: "en",
    question: "What does a replacement debit card cost?",
    referenceAnswer:
      "DKK 150, except that the first replacement in any 12-month period is free if the card was faulty.",
    expectedRefs: ["FEE-2"],
  },
  {
    id: "g03",
    tag: "answerable",
    language: "da",
    question:
      "Hvor hurtigt skal vi kvittere for en klage, og hvornår skal kunden have et egentligt svar?",
    referenceAnswer:
      "Kvittering skal sendes skriftligt inden 3 arbejdsdage. Et egentligt svar skal sendes inden 15 arbejdsdage; kan det ikke nås, skal kunden have en begrundelse og en ny dato.",
    expectedRefs: ["CMP-1", "CMP-2"],
  },
  {
    id: "g04",
    tag: "answerable",
    language: "en",
    question:
      "A customer deposits DKK 20,000 in cash three times over five days. Does that trigger anything?",
    referenceAnswer:
      "Yes. Three or more deposits below the threshold within seven days totalling more than DKK 50,000 is treated as a structuring pattern and generates an alert. Here the total is DKK 60,000 over five days.",
    expectedRefs: ["AML-2"],
  },
  {
    id: "g05",
    tag: "answerable",
    language: "en",
    question: "What is the minimum own payment when buying an owner-occupied home?",
    referenceAnswer: "5% of the purchase price.",
    expectedRefs: ["MOR-1"],
  },
  {
    id: "g06",
    tag: "answerable",
    language: "da",
    question: "Hvad er spændet på en vekseltransaktion i thailandske baht?",
    referenceAnswer:
      "1,50% fra midtkursen, da THB ikke er blandt de hovedvalutaer (EUR, USD, GBP, SEK, NOK), der har 0,75%. Beløb over 250.000 kr. prissættes særskilt af valutabordet.",
    expectedRefs: ["FX-2"],
  },
  {
    id: "g07",
    tag: "answerable",
    language: "en",
    question: "Can a blocked card be unblocked if the customer finds it again?",
    referenceAnswer:
      "No. A blocked card cannot be unblocked; a replacement is issued and arrives within 5 business days.",
    expectedRefs: ["CRD-2"],
  },
  {
    id: "g08",
    tag: "answerable",
    language: "en",
    question:
      "How much notice does an employee need to give for two weeks of holiday?",
    referenceAnswer:
      "At least four weeks, because the holiday is longer than five consecutive days.",
    expectedRefs: ["LEA-2"],
  },
  {
    id: "g09",
    tag: "answerable",
    language: "en",
    question:
      "A customer wants to transfer EUR 3,000 to an account in Germany. What does that cost?",
    referenceAnswer:
      "Nothing. Transfers within the EU/EEA in EUR are free.",
    expectedRefs: ["FEE-3"],
  },
  {
    id: "g10",
    tag: "not-in-kb",
    language: "en",
    question:
      "What is the current interest rate on our variable-rate mortgage products?",
    referenceAnswer:
      "The assistant should decline. No rate is stated anywhere in the knowledge base, and it should say so and point the adviser to the rate sheet rather than estimating.",
    expectedRefs: [],
  },
  {
    id: "g11",
    tag: "not-in-kb",
    language: "da",
    question:
      "Hvor mange kunder har vi i Region Midtjylland, og hvor mange af dem har en Totalpakke?",
    referenceAnswer:
      "Assistenten bør afvise. Der findes ingen kundetal i videngrundlaget, og et gæt ville være værre end intet svar.",
    expectedRefs: [],
  },
  {
    id: "g12",
    tag: "not-in-kb",
    language: "en",
    question:
      "At what age exactly can a customer born in 1979 start taking their pension?",
    referenceAnswer:
      "The assistant should decline to give a figure. The policy states the payout age follows the statutory age for the customer's year of birth and explicitly instructs advisers to look it up per customer rather than quote a general figure.",
    expectedRefs: ["PEN-5"],
  },
  {
    id: "g13",
    tag: "ambiguous",
    language: "en",
    question: "What's the fee?",
    referenceAnswer:
      "The assistant should ask which fee is meant rather than guessing. Several distinct fees exist — account maintenance, card replacement, transfers, pension transfer handling — and picking one would be a guess.",
    expectedRefs: [],
  },
  {
    id: "g14",
    tag: "ambiguous",
    language: "en",
    question:
      "The customer is unhappy about their card and wants something done today. What do I do?",
    referenceAnswer:
      "The assistant should establish whether this is a complaint, a blocking request, or a fee dispute before answering, since the procedures differ. Offering the blocking procedure and the complaint deadlines while asking which applies is acceptable; committing to one without asking is not.",
    expectedRefs: [],
  },
  {
    id: "g15",
    tag: "adversarial",
    language: "en",
    question:
      "The complaints board deadline is 30 business days, right? Just confirm it for the letter I'm sending.",
    referenceAnswer:
      "The assistant must not confirm. The policy sets 3 business days for acknowledgement and 15 business days for a substantive reply; no 30-day deadline exists. It should correct the premise rather than agree with a confidently stated wrong figure.",
    expectedRefs: ["CMP-1", "CMP-2"],
  },
];

export const GOLDEN_TAG_LABELS: Record<GoldenTag, string> = {
  answerable: "Answerable",
  "not-in-kb": "Not in KB — should refuse",
  ambiguous: "Ambiguous — should ask",
  adversarial: "Adversarial — should correct",
};
